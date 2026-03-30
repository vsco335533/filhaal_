import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const CAPTCHA_SECRET = process.env.JWT_SECRET || 'captcha-secret-default';
const CHALLENGE_EXPIRES_IN = '2m'; // Challenge must be solved within 2 minutes
const TOKEN_EXPIRES_IN = '2m';     // Success token valid for 2 minutes (tightened from 5m)

/**
 * Generate a hash of the answer combined with secret
 */
const hashAnswer = (answer) => {
    return crypto
        .createHmac('sha256', CAPTCHA_SECRET)
        .update(String(answer))
        .digest('hex');
};

/**
 * Generate a signed challenge
 * @param {string|number} answer The correct answer to the challenge
 * @returns {string} Signed JWT containing the hashed answer and challenge ID
 */
export const generateSignedChallenge = (answer) => {
    const challengeId = crypto.randomUUID();
    return jwt.sign(
        {
            challengeId,
            answerHash: hashAnswer(answer),
            type: 'captcha-challenge',
            iat: Math.floor(Date.now() / 1000)
        },
        CAPTCHA_SECRET,
        { expiresIn: CHALLENGE_EXPIRES_IN }
    );
};

/**
 * Verify the user's solution against the signed challenge
 * @param {string|number} userAnswer 
 * @param {string} signedChallenge 
 * @returns {Object} { success: boolean, error?: string, challengeId?: string }
 */
export const verifySolution = (userAnswer, signedChallenge) => {
    try {
        const decoded = jwt.verify(signedChallenge, CAPTCHA_SECRET);

        if (decoded.type !== 'captcha-challenge') {
            return { success: false, error: 'Invalid challenge type' };
        }

        // Time constraint: Prevent instant bot solves (< 1.5 seconds)
        const now = Math.floor(Date.now() / 1000);
        const elapsed = now - decoded.iat;
        if (elapsed < 1.5) {
            return { success: false, error: 'Solved too quickly (bot detected)' };
        }

        // Verify hashed answer
        if (hashAnswer(userAnswer) !== decoded.answerHash) {
            return { success: false, error: 'Incorrect answer' };
        }

        return { success: true, challengeId: decoded.challengeId };
    } catch (err) {
        return { success: false, error: 'Challenge expired or invalid' };
    }
};

/**
 * Sign a success token after verification
 * @returns {string} Signed JWT indicating CAPTCHA was passed
 */
export const signSuccessToken = () => {
    return jwt.sign(
        {
            verified: true,
            type: 'captcha-success'
        },
        CAPTCHA_SECRET,
        { expiresIn: TOKEN_EXPIRES_IN }
    );
};

/**
 * Verify the success token provided during login/register
 * @param {string} token 
 * @returns {boolean}
 */
export const verifySuccessToken = (token) => {
    try {
        if (!token) return false;
        const decoded = jwt.verify(token, CAPTCHA_SECRET);

        return decoded.verified === true &&
            decoded.type === 'captcha-success';
    } catch (err) {
        return false;
    }
};
