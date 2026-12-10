import { useId, useState } from "react"

import Button from "../../components/ui/Button.jsx"
import { formatTrackedValue } from "./explainTrace.js"
import { matchesPrediction } from "./pythonPractice.js"

export default function PythonPrediction({ heading, prompt, submission, question, onSubmit, onReveal, locked }) {
    const [guess, setGuess] = useState("")
    const id = useId()
    const checked = question && typeof submission === "string"
    const correct = checked && matchesPrediction(submission, question.value)
    return (
        <section className="python-prediction" aria-label={heading}>
            <h3>{heading}</h3>
            {checked ? <div role="status" className="python-prediction-feedback" data-correct={correct}>
                <p><strong>{correct ? "Correct" : "Not quite"}</strong></p>
                <p>Your prediction was <code>{submission}</code>. Python got <code>{formatTrackedValue(question.value)}</code>.</p>
            </div> : locked ? <p role="status">Prediction saved. You’ll see the result at the final step.</p> : <form onSubmit={event => {
                event.preventDefault()
                if (guess.trim()) onSubmit(guess.trim())
            }}>
                <label htmlFor={id}>{prompt}</label>
                <input id={id} value={guess} onChange={event => setGuess(event.target.value)}
                    autoComplete="off" spellCheck={false} maxLength={512} />
                <div className="python-prediction-controls">
                    <Button type="submit" variant="accent" disabled={!guess.trim()}>{onReveal ? "Check prediction" : "Save prediction"}</Button>
                    {onReveal && <Button onClick={onReveal}>Show answer</Button>}
                </div>
            </form>}
        </section>
    )
}
