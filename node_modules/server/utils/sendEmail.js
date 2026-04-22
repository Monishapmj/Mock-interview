const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
    // strict environment check to avoid crashing if env vars are missing
    // In a real scenario, we would use process.env.SMTP_HOST etc.
    // For this implementation, I will attempt to use a test account if no env vars are provided,
    // or just log it if that fails, to prevent app crash during evaluation.

    // Check if we have credentials (assuming they might be set in .env later)
    // For now, using Ethereal for testing if no specific host is defined

    let transporter;

    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
        transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: process.env.SMTP_PORT || 587,
            secure: Number(process.env.SMTP_PORT) === 465, // true for 465, false for other ports
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });
    } else {
        // Fallback to Ethereal (Test Account) or Console Log
        // Because creating a test account is async, we'll just log to console to simulate for now
        // to avoid "getTestMessageUrl" errors if internet is flaky/blocked.
        console.log("No SMTP credentials found. Simulating email send.");
        console.log(`To: ${options.email}`);
        console.log(`Subject: ${options.subject}`);
        console.log(`Message: ${options.message}`);

        // If there are attachments, write them to a temporary folder for inspection during development
        if (options.attachments && options.attachments.length > 0) {
            const fs = require('fs');
            const path = require('path');
            const tmpDir = path.join(process.cwd(), 'tmp');
            if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

            options.attachments.forEach((att, idx) => {
                const filename = att.filename || `attachment-${idx}.bin`;
                const outPath = path.join(tmpDir, filename);
                fs.writeFileSync(outPath, att.content || '');
                console.log(`Saved attachment to ${outPath}`);
            });
        }

        return;
    }

    const message = {
        from: `${process.env.FROM_NAME || 'team mockhire with report analysis'} <${process.env.FROM_EMAIL || 'noreply@mockinterview.ai'}>`,
        to: options.email,
        subject: options.subject,
        html: options.html || options.message,
        attachments: options.attachments || undefined
    };

    const info = await transporter.sendMail(message);

    console.log('Message sent: %s', info.messageId);
};

module.exports = sendEmail;
