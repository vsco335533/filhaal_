import axios from 'axios';

console.log("BREVO KEY:", process.env.BREVO_SMTP_KEY ? "Loaded" : "Missing");

/**
 * Send OTP for Password Reset using Brevo REST API
 */
export const sendResetOTP = async (email, otp) => {
    try {
        const isDev = process.env.NODE_ENV === 'development';

        // In development, always log to console for easy debugging
        if (isDev) {
            console.log('\n╔════════════════════════════════════════════════════╗');
            console.log('║           PASSWORD RESET OTP (DEV MODE)           ║');
            console.log('╠════════════════════════════════════════════════════╣');
            console.log(`║  Email: ${email.padEnd(43)} ║`);
            console.log(`║  OTP:   ${otp.padEnd(43)} ║`);
            console.log(`║  Valid for: 10 minutes${' '.repeat(27)} ║`);
            console.log('╚════════════════════════════════════════════════════╝\n');

            if (!process.env.BREVO_SMTP_KEY) {
                console.log('ℹ️  Skipping actual email sending (no BREVO_SMTP_KEY set)');
                return true;
            }
        }

        const response = await axios.post(
            'https://api.brevo.com/v3/smtp/email',
            {
                sender: {
                    name: "Filhaal Platform",
                    email: process.env.GMAIL_USER || "no-reply@filhaal.com"
                },
                to: [{ email: email }],
                subject: 'Password Reset OTP - Filhaal',
                htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #B91C1C; text-align: center;">Password Reset</h2>
            <p>Hello,</p>
            <p>You requested to reset your password. Please use the following 6-digit OTP to proceed:</p>
            <div style="background: #f9f9f9; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; color: #333; border-radius: 5px; margin: 20px 0;">
              ${otp}
            </div>
            <p>This OTP is valid for <strong>10 minutes</strong>. If you did not request this, please ignore this email.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #888; text-align: center;">Filhaal Digital Research Platform</p>
          </div>
        `
            },
            {
                headers: {
                    'api-key': process.env.BREVO_API_KEY,
                    'Content-Type': 'application/json'
                }
            }
        );

        console.log('✅ Reset OTP email sent via Brevo API:', response.data.messageId);
        return true;
    } catch (error) {
        console.error('❌ Failed to send email via Brevo API:', error.response?.data || error.message);
        return false;
    }
};

/**
 * Send OTP for Email Verification during Registration using Brevo REST API
 */
export const sendRegistrationOTP = async (email, otp, fullName) => {
    try {
        const isDev = process.env.NODE_ENV === 'development';

        if (isDev) {
            console.log('\n╔════════════════════════════════════════════════════╗');
            console.log('║         REGISTRATION VERIFICATION OTP (DEV)       ║');
            console.log('╠════════════════════════════════════════════════════╣');
            console.log(`║  Email: ${email.padEnd(43)} ║`);
            console.log(`║  OTP:   ${otp.padEnd(43)} ║`);
            console.log(`║  Valid for: 5 minutes${' '.repeat(28)} ║`);
            console.log('╚════════════════════════════════════════════════════╝\n');

            if (!process.env.BREVO_API_KEY) {
                console.log('ℹ️  Skipping actual email sending (no BREVO_API_KEY set)');
                return true;
            }
        }

        const response = await axios.post(
            'https://api.brevo.com/v3/smtp/email',
            {
                sender: {
                    name: "Filhaal Platform",
                    email: process.env.GMAIL_USER || "no-reply@filhaal.com"
                },
                to: [{ email: email }],
                subject: 'Verify Your Email - Filhaal',
                htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #B91C1C; text-align: center;">Welcome to Filhaal!</h2>
            <p>Hello ${fullName || ''},</p>
            <p>Thank you for creating an account. Please verify your email address using the following 6-digit OTP:</p>
            <div style="background: #f9f9f9; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #B91C1C; border-radius: 8px; margin: 20px 0; border: 2px dashed #B91C1C;">
              ${otp}
            </div>
            <p>This OTP is valid for <strong>5 minutes</strong>. If you did not create an account, please ignore this email.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #888; text-align: center;">Filhaal Digital Research Platform</p>
          </div>
        `
            },
            {
                headers: {
                    'api-key': process.env.BREVO_API_KEY,
                    'Content-Type': 'application/json'
                }
            }
        );

        console.log('✅ Registration OTP email sent via Brevo API:', response.data.messageId);
        return true;
    } catch (error) {
        console.error('❌ Failed to send registration OTP via Brevo API:', error.response?.data || error.message);
        return false;
    }
};
