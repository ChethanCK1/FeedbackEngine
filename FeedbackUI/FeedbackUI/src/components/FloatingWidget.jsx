import ChatWindow from "./ChatWindow"

export default function FloatingWidget({ open, setOpen }) {
    return (
        <>
            {/* Toggle button - still visible so user can reopen */}
            <button
                onClick={() => setOpen(!open)}
                className="
                fixed bottom-6 right-6
                w-14 h-14
                rounded-full
                bg-gradient-to-r from-blue-500 to-purple-600
                shadow-xl
                flex items-center justify-center
                text-white text-2xl
                hover:scale-105
                transition-transform
                z-50
                "
            >
                {open ? "✕" : "💬"}
            </button>

            {open && <ChatWindow close={() => setOpen(false)} />}
        </>
    )
}