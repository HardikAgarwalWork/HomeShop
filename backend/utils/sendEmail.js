const nodemailer = require('nodemailer');

const sendEmail = async ({ email, subject, message }) => {
  const emailUser = process.env.GMAIL_USER || process.env.EMAIL_USER;
  const emailPass = process.env.GMAIL_PASS || process.env.EMAIL_PASS;

  if (!emailUser || !emailPass) {
    const err = new Error('Email service credentials (GMAIL_USER/GMAIL_PASS or EMAIL_USER/EMAIL_PASS) are not configured.');
    console.error(err.message);
    throw err;
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: emailUser,
        pass: emailPass, // App Password mapping
      },
    });

    const mailOptions = {
      from: `"Home-Shop Support" <${emailUser}>`,
      to: email,
      subject: subject,
      html: message,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Email successfully sent to ${email}`);
  } catch (error) {
    console.error(`Failed to send email to ${email}: ${error.message}`);
    throw error;
  }
};

module.exports = sendEmail;