/**
 * Calculate System Usability Scale (SUS) score
 * SUS uses 10 specific questions with a 5-point scale
 *
 * This function is flexible and will:
 * - Only process answers with numeric values (ignore text answers)
 * - Only process answers from predefined SUS question IDs
 * - Return null if not enough SUS questions are provided
 *
 * @param {Array} answers - Array of answer objects with question_id and value
 * @returns {number|null} - SUS score (0-100) or null if calculation not possible
 */

// Define which question IDs are part of the SUS scale
// Adjust these IDs based on your actual survey question mapping
const SUS_QUESTION_IDS = [1, 2, 3, 4, 5, 6, 8, 9, 10] // Typically 9 questions for SUS (odd = positive, even = negative sentiment)

exports.calculateSUS = (answers) => {
    // Filter for numeric SUS answers only
    const susAnswers = answers.filter(ans =>
        ans.value !== null &&
        ans.value !== undefined &&
        SUS_QUESTION_IDS.includes(ans.question_id)
    )

    // Need at least some SUS answers to calculate
    if (susAnswers.length === 0) {
        console.warn('No valid SUS answers found for score calculation')
        return null
    }

    let score = 0

    for (const ans of susAnswers) {
        const value = parseInt(ans.value)

        // Validate the value is in expected range (1-5)
        if (isNaN(value) || value < 1 || value > 5) {
            console.warn(`Invalid SUS answer value for question ${ans.question_id}: ${ans.value}`)
            continue
        }

        // Odd questions (1, 3, 5, 9...): contribution = value - 1
        // Even questions (2, 4, 6, 8...): contribution = 5 - value
        if (ans.question_id % 2 === 1) {
            // Odd question ID - positive sentiment
            score += (value - 1)
        } else {
            // Even question ID - negative sentiment (reverse scale)
            score += (5 - value)
        }
    }

    // SUS score is calculated as: (sum / (number of questions × 4)) × 25
    // This normalizes the score to 0-100
    const susScore = (score / (susAnswers.length * 4)) * 25

    console.log(`SUS Score calculated: ${susScore.toFixed(2)} from ${susAnswers.length} questions`)
    return Math.round(susScore)
}

/**
 * Optional: Validate survey answers before processing
 * Use this in your controller or middleware for pre-validation
 */
exports.validateAnswers = (answers) => {
    const errors = []

    if (!Array.isArray(answers)) {
        errors.push('Answers must be an array')
        return errors
    }

    if (answers.length === 0 || answers.length > 10) {
        errors.push('Answers must contain 1-10 items')
    }

    answers.forEach((ans, idx) => {
        if (!ans.question_id) {
            errors.push(`Answer at index ${idx} missing question_id`)
        }

        if ((ans.value === null || ans.value === undefined) && !ans.text_value) {
            errors.push(`Answer for question ${ans.question_id} must have either value or text_value`)
        }

        // If it has a value, validate it's a valid number
        if (ans.value !== null && ans.value !== undefined) {
            if (isNaN(ans.value)) {
                errors.push(`Answer for question ${ans.question_id} has invalid numeric value`)
            }
        }
    })

    return errors
}