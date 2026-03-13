import { useEffect, useState } from "react"
import { getQuestions, submitFeedback } from "../services/api"

// NPS question shown before SUS questions
const NPS_QUESTION = {
    id: "nps",
    type: "nps",
    text: "How likely are you to recommend this course to a friend or colleague?"
}

// Labels for SUS 1-5 scale
const SUS_LABELS = ["Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"]

// NPS score classification
function getNPSCategory(score) {
    if (score >= 9) return { label: "Promoter 🌟", color: "text-green-600" }
    if (score >= 7) return { label: "Passive 😐", color: "text-yellow-600" }
    return { label: "Detractor 😞", color: "text-red-500" }
}

// SUS score interpretation
function getSUSGrade(score) {
    if (score >= 90) return { grade: "A+", label: "Best Imaginable", color: "text-green-600" }
    if (score >= 80) return { grade: "A", label: "Excellent", color: "text-green-500" }
    if (score >= 70) return { grade: "B", label: "Good", color: "text-blue-500" }
    if (score >= 60) return { grade: "C", label: "Okay", color: "text-yellow-500" }
    if (score >= 50) return { grade: "D", label: "Poor", color: "text-orange-500" }
    return { grade: "F", label: "Awful", color: "text-red-500" }
}

function calculateSUSPreview(answers) {
    let total = 0
    Object.entries(answers).forEach(([qid, value], index) => {
        if (qid === "nps") return
        if (index % 2 === 0) total += value - 1
        else total += 5 - value
    })
    return total * 2.5
}

// Bot message bubble
function BotMessage({ text }) {
    return (
        <div className="flex gap-3 items-start">
            <div className="
                w-8 h-8 shrink-0
                rounded-full
                bg-gradient-to-r from-blue-500 to-purple-500
                flex items-center justify-center
                text-white text-xs
            ">
                🤖
            </div>
            <div className="bg-gray-100 rounded-2xl rounded-tl-none px-4 py-3 text-sm text-gray-700 leading-relaxed max-w-[260px]">
                {text}
            </div>
        </div>
    )
}

// NPS 0-10 spectrum
function NPSInput({ value, onChange }) {
    return (
        <div className="ml-11 space-y-2">
            <div className="flex gap-1 flex-wrap">
                {Array.from({ length: 11 }, (_, i) => i).map(num => {
                    const isSelected = value === num
                    let bg = "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    if (num <= 6) bg = isSelected ? "bg-red-500 text-white" : "bg-red-50 text-red-600 hover:bg-red-100"
                    else if (num <= 8) bg = isSelected ? "bg-yellow-500 text-white" : "bg-yellow-50 text-yellow-600 hover:bg-yellow-100"
                    else bg = isSelected ? "bg-green-500 text-white" : "bg-green-50 text-green-600 hover:bg-green-100"

                    return (
                        <button
                            key={num}
                            onClick={() => onChange(num)}
                            className={`
                                w-8 h-8 rounded-lg text-xs font-bold transition-all
                                ${bg}
                                ${isSelected ? "scale-110 shadow-md" : ""}
                            `}
                        >
                            {num}
                        </button>
                    )
                })}
            </div>
            <div className="flex justify-between text-[10px] text-gray-400 px-1">
                <span>Not likely</span>
                <span>Extremely likely</span>
            </div>
            {value !== undefined && (
                <p className={`text-xs font-semibold ${getNPSCategory(value).color}`}>
                    {getNPSCategory(value).label}
                </p>
            )}
        </div>
    )
}

// SUS 1-5 spectrum
function SUSInput({ questionId, value, onChange }) {
    return (
        <div className="ml-11 space-y-1">
            <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(num => {
                    const isSelected = value === num
                    return (
                        <button
                            key={num}
                            onClick={() => onChange(questionId, num)}
                            title={SUS_LABELS[num - 1]}
                            className={`
                                flex-1 py-2 rounded-xl text-sm font-bold transition-all border-2
                                ${isSelected
                                ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white border-transparent scale-105 shadow-md"
                                : "bg-gray-50 text-gray-500 border-gray-200 hover:border-purple-300 hover:text-purple-600"}
                            `}
                        >
                            {num}
                        </button>
                    )
                })}
            </div>
            <div className="flex justify-between text-[10px] text-gray-400 px-1">
                <span>Strongly Disagree</span>
                <span>Strongly Agree</span>
            </div>
        </div>
    )
}

export default function QuestionRenderer({ clientId, course, onBack }) {
    const [susQuestions, setSusQuestions] = useState([])
    const [answers, setAnswers] = useState({})
    const [submitted, setSubmitted] = useState(false)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)

    // All questions: NPS first, then SUS
    const allQuestions = [NPS_QUESTION, ...susQuestions]

    useEffect(() => {
        async function load() {
            setLoading(true)
            const data = await getQuestions(clientId)
            setSusQuestions(data.questions || [])
            setLoading(false)
        }
        load()
    }, [clientId])

    const handleSUSAnswer = (questionId, value) => {
        setAnswers(prev => ({ ...prev, [questionId]: value }))
    }

    const handleNPSAnswer = (value) => {
        setAnswers(prev => ({ ...prev, nps: value }))
    }

    const answeredCount = Object.keys(answers).length
    const totalCount = allQuestions.length
    const allAnswered = answeredCount === totalCount

    const handleSubmit = async () => {
        if (!allAnswered) return
        setSubmitting(true)

        const susAnswers = susQuestions.map(q => ({
            question_id: q.id,
            value: answers[q.id]
        }))

        const payload = {
            client_id: Number(clientId),
            answers: susAnswers,
            nps_score: answers.nps,
            course
        }

        await submitFeedback(payload)
        setSubmitting(false)
        setSubmitted(true)
    }

    // Thank you screen
    if (submitted) {
        const susScore = calculateSUSPreview(
            Object.fromEntries(susQuestions.map((q, i) => [i, answers[q.id]]))
        )
        const susGrade = getSUSGrade(susScore)
        const npsCategory = getNPSCategory(answers.nps)

        return (
            <div className="text-center space-y-4 py-4">
                <div className="text-4xl">🎉</div>
                <p className="font-semibold text-gray-700">Thank you for your feedback!</p>
                <p className="text-xs text-gray-400">Your responses help us improve {course}.</p>

                <div className="bg-gray-50 rounded-xl p-4 space-y-3 text-sm">
                    <div className="flex justify-between items-center">
                        <span className="text-gray-500">NPS Score</span>
                        <span className={`font-bold ${npsCategory.color}`}>
                            {answers.nps}/10 — {npsCategory.label}
                        </span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-gray-500">Usability (SUS)</span>
                        <span className={`font-bold ${susGrade.color}`}>
                            {susScore.toFixed(0)}/100 — {susGrade.label}
                        </span>
                    </div>
                </div>
            </div>
        )
    }

    if (loading) {
        return (
            <div className="flex justify-center items-center py-10">
                <div className="w-6 h-6 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
            </div>
        )
    }

    return (
        <div className="space-y-5">
            {/* Progress bar */}
            <div className="space-y-1">
                <div className="flex justify-between text-xs text-gray-400">
                    <span>Question {Math.min(answeredCount + 1, totalCount)} of {totalCount}</span>
                    <span>{Math.round((answeredCount / totalCount) * 100)}% done</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5">
                    <div
                        className="bg-gradient-to-r from-blue-500 to-purple-600 h-1.5 rounded-full transition-all duration-500"
                        style={{ width: `${(answeredCount / totalCount) * 100}%` }}
                    />
                </div>
            </div>

            {/* NPS Question */}
            <div className="space-y-3">
                <BotMessage text={NPS_QUESTION.text} />
                <NPSInput value={answers.nps} onChange={handleNPSAnswer} />
            </div>

            {/* Divider */}
            <div className="flex items-center gap-2">
                <div className="flex-1 h-px bg-gray-100" />
                <span className="text-[10px] text-gray-400 uppercase tracking-wider">Usability Questions</span>
                <div className="flex-1 h-px bg-gray-100" />
            </div>

            {/* SUS Questions */}
            {susQuestions.map((q, index) => (
                <div key={q.id} className="space-y-3">
                    <BotMessage text={`${index + 1}. ${q.question_text}`} />
                    <SUSInput
                        questionId={q.id}
                        value={answers[q.id]}
                        onChange={handleSUSAnswer}
                    />
                </div>
            ))}

            {/* Submit */}
            <div className="flex items-center justify-between pt-2">
                <button
                    onClick={onBack}
                    className="text-xs text-gray-400 hover:text-gray-600 transition"
                >
                    ← Change course
                </button>
                <button
                    onClick={handleSubmit}
                    disabled={!allAnswered || submitting}
                    className="
                        bg-gradient-to-r from-blue-500 to-purple-600
                        text-white px-5 py-2 rounded-xl
                        text-sm font-semibold shadow
                        disabled:opacity-40 disabled:cursor-not-allowed
                        hover:opacity-90 transition
                        flex items-center gap-2
                    "
                >
                    {submitting ? (
                        <>
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Sending...
                        </>
                    ) : (
                        `Submit${!allAnswered ? ` (${totalCount - answeredCount} left)` : ""}`
                    )}
                </button>
            </div>
        </div>
    )
}