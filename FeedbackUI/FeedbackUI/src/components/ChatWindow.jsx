import { useState } from "react"
import CourseSelector from "./CourseSelector"
import QuestionRenderer from "./QuestionRenderer"

export default function ChatWindow({ close }) {
    // null = no course selected, string = selected course
    const [selectedCourse, setSelectedCourse] = useState(null)

    return (
        <div className="
            fixed bottom-24 right-6
            w-[380px]
            bg-white
            rounded-2xl
            shadow-2xl
            overflow-hidden
            flex flex-col
            z-50
            border border-gray-100
        ">
            {/* HEADER */}
            <div className="
                flex items-center justify-between
                px-4 py-3
                text-white
                bg-gradient-to-r from-blue-500 to-purple-600
            ">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm">
                        🤖
                    </div>
                    <div>
                        <p className="font-semibold text-sm leading-tight">Course Feedback Bot</p>
                        {selectedCourse && (
                            <p className="text-xs text-white/70 leading-tight">{selectedCourse}</p>
                        )}
                    </div>
                </div>
                <button
                    onClick={close}
                    className="text-xl opacity-80 hover:opacity-100 transition"
                >
                    ✕
                </button>
            </div>

            {/* BODY */}
            <div className="p-4 space-y-4 overflow-y-auto max-h-[500px]">
                {!selectedCourse ? (
                    // Step 1: Select a course first
                    <CourseSelector onSelect={setSelectedCourse} />
                ) : (
                    // Step 2: Show questions after course selected
                    <QuestionRenderer
                        clientId="1"
                        course={selectedCourse}
                        onBack={() => setSelectedCourse(null)}
                    />
                )}
            </div>
        </div>
    )
}