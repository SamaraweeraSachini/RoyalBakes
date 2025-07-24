const nodemailer = require('nodemailer');

// Create a transporter using Gmail's SMTP server
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER, // 👈 Defined in .env
    pass: process.env.EMAIL_PASS, // 👈 Defined in .env
  },
});

// Function to send email
const sendMail = async ({ to, subject, text, html }) => {
  await transporter.sendMail({
    from: process.env.EMAIL_USER, // Sender address
    to,                           // Recipient address
    subject,                      // Subject line
    text,                         // Plain text body
    html,                         // HTML body (optional)
  });
};

module.exports = sendMail;