use argon2::{Algorithm, Argon2, Params, Version};
use chacha20poly1305::aead::{Aead, KeyInit};
use chacha20poly1305::{XChaCha20Poly1305, XNonce};
use hkdf::Hkdf;
use rand::rngs::OsRng;
use rand::RngCore;
use sha2::{Digest, Sha256};
use zeroize::{Zeroize, ZeroizeOnDrop};

pub const CHUNK_SIZE: usize = 64 * 1024;
pub const TAG_LEN: usize = 16;
pub const MAGIC: &[u8; 4] = b"RLV1";
pub const HEADER_LEN: usize = 4 + 16 + 8 + 4; // 32 bytes

/// 256-bit key material that automatically wipes itself from memory on drop.
#[derive(Clone, Zeroize, ZeroizeOnDrop)]
pub struct MasterKey {
    bytes: [u8; 32],
}

impl MasterKey {
    pub fn from_bytes(bytes: [u8; 32]) -> Self {
        Self { bytes }
    }

    pub fn as_bytes(&self) -> &[u8; 32] {
        &self.bytes
    }
}

pub fn random_salt() -> [u8; 16] {
    let mut salt = [0u8; 16];
    OsRng.fill_bytes(&mut salt);
    salt
}

pub fn random_nonce_prefix() -> [u8; 16] {
    let mut prefix = [0u8; 16];
    OsRng.fill_bytes(&mut prefix);
    prefix
}

/// Derive a 256-bit master key from a passphrase and 16-byte salt via Argon2id.
pub fn derive_master_key(passphrase: &str, salt: &[u8; 16]) -> Result<MasterKey, String> {
    let params = Params::new(19_456, 2, 1, Some(32))
        .map_err(|e| format!("Invalid Argon2id params: {e}"))?;
    let argon2 = Argon2::new(Algorithm::Argon2id, Version::V0x13, params);
    let mut out = [0u8; 32];
    argon2
        .hash_password_into(passphrase.as_bytes(), salt, &mut out)
        .map_err(|e| format!("Argon2id KDF failed: {e}"))?;
    Ok(MasterKey::from_bytes(out))
}

/// Derive a domain-separated 256-bit subkey via HKDF-SHA256.
pub fn derive_subkey(master: &MasterKey, info: &[u8]) -> Result<MasterKey, String> {
    let hk = Hkdf::<Sha256>::new(None, master.as_bytes());
    let mut okm = [0u8; 32];
    hk.expand(info, &mut okm)
        .map_err(|e| format!("HKDF expand failed: {e}"))?;
    Ok(MasterKey::from_bytes(okm))
}

fn chunk_nonce(prefix: &[u8; 16], chunk_index: u64) -> [u8; 24] {
    let mut nonce = [0u8; 24];
    nonce[..16].copy_from_slice(prefix);
    nonce[16..].copy_from_slice(&chunk_index.to_le_bytes());
    nonce
}

/// Encrypt arbitrary bytes into the ReadingLife chunked XChaCha20-Poly1305 format.
/// Returns (encrypted_bytes, nonce_prefix_hex).
pub fn encrypt_chunks(key: &MasterKey, plaintext: &[u8]) -> Result<(Vec<u8>, String), String> {
    let cipher = XChaCha20Poly1305::new(key.as_bytes().into());
    let prefix = random_nonce_prefix();
    let orig_len = plaintext.len() as u64;
    let chunk_size = CHUNK_SIZE as u32;

    let num_chunks = if plaintext.is_empty() {
        1
    } else {
        (plaintext.len() + CHUNK_SIZE - 1) / CHUNK_SIZE
    };

    let mut out = Vec::with_capacity(HEADER_LEN + plaintext.len() + num_chunks * TAG_LEN);
    out.extend_from_slice(MAGIC);
    out.extend_from_slice(&prefix);
    out.extend_from_slice(&orig_len.to_le_bytes());
    out.extend_from_slice(&chunk_size.to_le_bytes());

    if plaintext.is_empty() {
        let nonce_bytes = chunk_nonce(&prefix, 0);
        let ct = cipher
            .encrypt(XNonce::from_slice(&nonce_bytes), [].as_ref())
            .map_err(|_| "Chunk 0 encryption failed".to_string())?;
        out.extend_from_slice(&ct);
    } else {
        for (i, chunk) in plaintext.chunks(CHUNK_SIZE).enumerate() {
            let nonce_bytes = chunk_nonce(&prefix, i as u64);
            let ct = cipher
                .encrypt(XNonce::from_slice(&nonce_bytes), chunk)
                .map_err(|_| format!("Chunk {i} encryption failed"))?;
            out.extend_from_slice(&ct);
        }
    }

    Ok((out, bytes_to_hex(&prefix)))
}

#[derive(Debug, Clone, Copy)]
pub struct VaultHeader {
    pub nonce_prefix: [u8; 16],
    pub orig_len: u64,
    pub chunk_size: usize,
}

pub fn parse_header(encrypted: &[u8]) -> Result<VaultHeader, String> {
    if encrypted.len() < HEADER_LEN {
        return Err("Encrypted file too short for header".to_string());
    }
    if &encrypted[..4] != MAGIC {
        return Err("Invalid vault file magic header".to_string());
    }
    let mut nonce_prefix = [0u8; 16];
    nonce_prefix.copy_from_slice(&encrypted[4..20]);
    let orig_len = u64::from_le_bytes(encrypted[20..28].try_into().unwrap());
    let chunk_size = u32::from_le_bytes(encrypted[28..32].try_into().unwrap()) as usize;
    if chunk_size == 0 {
        return Err("Invalid chunk size 0".to_string());
    }
    Ok(VaultHeader {
        nonce_prefix,
        orig_len,
        chunk_size,
    })
}

/// Decrypt an entire chunked XChaCha20-Poly1305 payload, verifying every chunk's Poly1305 tag.
pub fn decrypt_chunks(key: &MasterKey, encrypted: &[u8]) -> Result<Vec<u8>, String> {
    let header = parse_header(encrypted)?;
    decrypt_chunk_range(key, encrypted, 0, header.orig_len as usize)
}

/// Decrypt only the chunks overlapping [offset, offset + len) for fast random-access PDF reading.
pub fn decrypt_chunk_range(
    key: &MasterKey,
    encrypted: &[u8],
    offset: u64,
    len: usize,
) -> Result<Vec<u8>, String> {
    let header = parse_header(encrypted)?;
    let cipher = XChaCha20Poly1305::new(key.as_bytes().into());

    if header.orig_len == 0 {
        // Still authenticate empty chunk 0
        let body = &encrypted[HEADER_LEN..];
        let nonce_bytes = chunk_nonce(&header.nonce_prefix, 0);
        cipher
            .decrypt(XNonce::from_slice(&nonce_bytes), body)
            .map_err(|_| "Authentication failed (tampered or wrong key)".to_string())?;
        return Ok(Vec::new());
    }

    if offset >= header.orig_len || len == 0 {
        return Ok(Vec::new());
    }

    let end = (offset + len as u64).min(header.orig_len);
    let cs = header.chunk_size as u64;
    let first_chunk = offset / cs;
    let last_chunk = (end - 1) / cs;
    let enc_chunk_stride = header.chunk_size + TAG_LEN;
    let body = &encrypted[HEADER_LEN..];

    let mut result = Vec::with_capacity((end - offset) as usize);

    for chunk_idx in first_chunk..=last_chunk {
        let enc_start = (chunk_idx as usize) * enc_chunk_stride;
        let plain_chunk_len = ((header.orig_len - chunk_idx * cs).min(cs)) as usize;
        let enc_end = enc_start + plain_chunk_len + TAG_LEN;
        if enc_end > body.len() {
            return Err(format!("Truncated ciphertext at chunk {chunk_idx}"));
        }

        let nonce_bytes = chunk_nonce(&header.nonce_prefix, chunk_idx);
        let plain = cipher
            .decrypt(XNonce::from_slice(&nonce_bytes), &body[enc_start..enc_end])
            .map_err(|_| {
                format!("Authentication failed on chunk {chunk_idx} (tampered or wrong key)")
            })?;

        let chunk_plain_start = chunk_idx * cs;
        let slice_start = offset.saturating_sub(chunk_plain_start) as usize;
        let slice_end = (end - chunk_plain_start).min(plain.len() as u64) as usize;
        result.extend_from_slice(&plain[slice_start..slice_end]);
    }

    Ok(result)
}

pub fn sha256_hex(data: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(data);
    bytes_to_hex(&hasher.finalize())
}

pub fn bytes_to_hex(bytes: &[u8]) -> String {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let mut s = String::with_capacity(bytes.len() * 2);
    for &b in bytes {
        s.push(HEX[(b >> 4) as usize] as char);
        s.push(HEX[(b & 0x0f) as usize] as char);
    }
    s
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_argon2id_and_hkdf_deterministic() {
        let salt = [7u8; 16];
        let k1 = derive_master_key("odyssey-study-passphrase", &salt).unwrap();
        let k2 = derive_master_key("odyssey-study-passphrase", &salt).unwrap();
        assert_eq!(k1.as_bytes(), k2.as_bytes());

        let other_salt = [8u8; 16];
        let k3 = derive_master_key("odyssey-study-passphrase", &other_salt).unwrap();
        assert_ne!(k1.as_bytes(), k3.as_bytes());

        let sub_vault = derive_subkey(&k1, b"readinglife/vault/v1").unwrap();
        let sub_backup = derive_subkey(&k1, b"readinglife/backup/v1").unwrap();
        assert_ne!(sub_vault.as_bytes(), sub_backup.as_bytes());
    }

    #[test]
    fn test_chunked_encrypt_decrypt_roundtrip_and_range() {
        let salt = random_salt();
        let master = derive_master_key("test-passphrase", &salt).unwrap();
        let vault_key = derive_subkey(&master, b"readinglife/vault/v1").unwrap();

        // 160 KB payload spans 3 x 64 KB chunks
        let payload: Vec<u8> = (0..(160 * 1024)).map(|i| (i % 251) as u8).collect();
        let (encrypted, nonce_hex) = encrypt_chunks(&vault_key, &payload).unwrap();
        assert_eq!(nonce_hex.len(), 32);

        let decrypted = decrypt_chunks(&vault_key, &encrypted).unwrap();
        assert_eq!(decrypted, payload);

        // Random-access slice crossing chunk 0 -> chunk 1 boundary
        let offset = (CHUNK_SIZE as u64) - 512;
        let slice_len = 2048;
        let range = decrypt_chunk_range(&vault_key, &encrypted, offset, slice_len).unwrap();
        assert_eq!(range, &payload[offset as usize..(offset as usize + slice_len)]);
    }

    #[test]
    fn test_tamper_detection_fails_decryption() {
        let salt = random_salt();
        let master = derive_master_key("secure-vault", &salt).unwrap();
        let vault_key = derive_subkey(&master, b"readinglife/vault/v1").unwrap();
        let wrong_key = derive_subkey(&master, b"readinglife/wrong/v1").unwrap();

        let payload: Vec<u8> = (0..(130 * 1024)).map(|i| (i * 7 % 256) as u8).collect();
        let (mut encrypted, _) = encrypt_chunks(&vault_key, &payload).unwrap();

        // Wrong key must fail
        assert!(decrypt_chunks(&wrong_key, &encrypted).is_err());

        // Flip a byte in chunk 1 ciphertext
        let tamper_idx = HEADER_LEN + CHUNK_SIZE + TAG_LEN + 42;
        encrypted[tamper_idx] ^= 0xFF;
        assert!(decrypt_chunks(&vault_key, &encrypted).is_err());

        // Restore and flip a byte in chunk 0 Poly1305 tag
        encrypted[tamper_idx] ^= 0xFF;
        let tag_idx = HEADER_LEN + CHUNK_SIZE + 5;
        encrypted[tag_idx] ^= 0x01;
        assert!(decrypt_chunks(&vault_key, &encrypted).is_err());
    }
}
