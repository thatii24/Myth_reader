import React from "react";
import { motion } from "framer-motion";
import { Book } from "../../data/studyData";

interface BookJacketCardProps {
  book: Book;
  onClick: () => void;
  size?: "sm" | "md" | "lg";
  showProgress?: boolean;
}

export const BookJacketCard: React.FC<BookJacketCardProps> = ({
  book,
  onClick,
  size = "md",
  showProgress = false,
}) => {
  const dims =
    size === "sm"
      ? "w-[138px] h-[196px]"
      : size === "lg"
      ? "w-[228px] h-[324px]"
      : "w-[154px] h-[218px]";

  return (
    <motion.button
      whileHover={{ y: -6, rotateY: -5 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 280, damping: 24 }}
      onClick={onClick}
      className="group text-left flex flex-col focus:outline-none"
      style={{ perspective: 900 }}
    >
      <div
        className={`relative ${dims} rounded-[6px] overflow-hidden border border-[#ccb281]/50 shadow-[0_14px_30px_rgba(0,0,0,0.42)] group-hover:shadow-[0_20px_42px_rgba(0,0,0,0.52)] transition-shadow`}
      >
        <img
          src={book.coverImage}
          alt={book.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Spine & ink wash gradient */}
        <div className="absolute inset-0 book-spine-shadow pointer-events-none" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(11,31,58,0.06) 0%, rgba(11,31,58,0.16) 46%, rgba(11,24,40,0.88) 78%, rgba(9,20,34,0.97) 100%)",
          }}
        />
        {/* Inner gold hairline frame */}
        <div className="absolute inset-[6px] rounded-[3px] border border-[#f6d99c]/30 pointer-events-none" />

        {/* Title & Author overlay */}
        <div className="absolute inset-x-3 bottom-3 flex flex-col">
          <div className="font-serif font-semibold text-[#fff5d9] leading-[1.08] text-[17px] drop-shadow-sm">
            {book.titleLines[0]}
            {book.titleLines[1] && (
              <>
                <br />
                {book.titleLines[1]}
              </>
            )}
          </div>
          <div className="font-display text-[9.5px] tracking-[0.16em] text-[#fae3ac]/90 uppercase mt-1.5">
            {book.author}
          </div>
          {showProgress && book.progress > 0 && (
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between text-[9.5px] font-medium text-[#fae3ac]/90 tabular-nums">
                <span>Progress</span>
                <span>{Number(book.progress).toFixed(2)}%</span>
              </div>
              <div className="h-1 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-[#e8b84a] rounded-full"
                  style={{ width: `${Math.min(100, book.progress)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.button>
  );
};
