use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JobInfo {
    pub id: String,
    pub kind: String,
    pub status: String,
    pub progress: f32,
    pub message: String,
    pub created_at: String,
}

#[derive(Default)]
pub struct JobTracker {
    jobs: HashMap<String, JobInfo>,
}

impl JobTracker {
    pub fn start(&mut self, kind: &str, message: &str) -> JobInfo {
        let job = JobInfo {
            id: Uuid::new_v4().to_string(),
            kind: kind.to_string(),
            status: "running".to_string(),
            progress: 0.0,
            message: message.to_string(),
            created_at: chrono::Utc::now().to_rfc3339(),
        };
        self.jobs.insert(job.id.clone(), job.clone());
        job
    }

    pub fn complete(&mut self, id: &str, message: &str) {
        if let Some(job) = self.jobs.get_mut(id) {
            job.status = "completed".to_string();
            job.progress = 1.0;
            job.message = message.to_string();
        }
    }

    pub fn list(&self) -> Vec<JobInfo> {
        self.jobs.values().cloned().collect()
    }
}
