import React from 'react';
import clsx from 'clsx';

const OPTIONS = ["1", "2", "3", "5", "8", "13", "?"];

const VotingGrid = ({ selectedVote, onVote, disabled }) => {
    return (
        <div className="grid grid-cols-4 gap-4 max-w-lg mx-auto mt-8">
            {OPTIONS.map((val) => (
                <button
                    key={val}
                    onClick={() => !disabled && onVote(val)}
                    disabled={disabled}
                    className={clsx(
                        "aspect-[2/3] rounded-xl text-2xl font-bold shadow-md transition-all transform hover:-translate-y-1",
                        selectedVote === val
                            ? "bg-indigo-600 text-white ring-4 ring-indigo-300 scale-105"
                            : "bg-white text-gray-800 hover:bg-indigo-50",
                        disabled && "opacity-50 cursor-not-allowed hover:transform-none"
                    )}
                >
                    {val}
                </button>
            ))}
        </div>
    );
};

export default VotingGrid;
