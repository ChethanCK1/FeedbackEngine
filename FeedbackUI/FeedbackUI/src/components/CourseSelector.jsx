import { useState } from "react"

const courses = [
    "Web Development",
    "React Advanced",
    "Node Backend"
]

export default function CourseSelector({ onSelect }) {
    const [selected, setSelected] = useState("")

    const handleProceed = () => {
        if (selected) onSelect(selected)
    }

    return (
        <div className="space-y-4">
            {/* Bot message */}
            <div className="flex gap-3 items-start">
                <div className="
                    w-8 h-8 shrink-0
                    rounded-full
                    bg-gradient-to-r from-blue-500 to-purple-500
                    flex items-center justify-center
                    text-white text-sm
                ">
                    🤖
                </div>
                <div className="bg-gray-100 rounded-2xl rounded-tl-none px-4 py-3 text-sm text-gray-700 leading-relaxed">
                    Hi there! 👋 We'd love your feedback. Which course would you like to review today?
                </div>
            </div>

            {/* Course select */}
            <div className="ml-11 space-y-3">
                <select
                    value={selected}
                    onChange={e => setSelected(e.target.value)}
                    className="
                        w-full
                        border border-gray-200
                        rounded-xl
                        px-3 py-2.5
                        text-sm text-gray-700
                        bg-white
                        focus:ring-2 focus:ring-purple-400 focus:border-transparent
                        outline-none
                        shadow-sm
                    "
                >
                    <option value="">-- Choose a course --</option>
                    {courses.map(course => (
                        <option key={course} value={course}>{course}</option>
                    ))}
                </select>

                <button
                    onClick={handleProceed}
                    disabled={!selected}
                    className="
                        w-full
                        bg-gradient-to-r from-blue-500 to-purple-600
                        text-white
                        py-2.5 rounded-xl
                        text-sm font-semibold
                        disabled:opacity-40 disabled:cursor-not-allowed
                        hover:opacity-90 transition
                        shadow-sm
                    "
                >
                    Start Feedback →
                </button>
            </div>
        </div>
    )
}