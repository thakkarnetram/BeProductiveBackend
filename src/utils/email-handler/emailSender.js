const nodemailer = require("nodemailer");

exports.verifyEmail = async (email, token) => {
  let transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_ID,
      pass: process.env.GMAIL_PASS,
    },
  });
  const link = `${process.env.ROOT_URL_KOYEB}/auth/api/v1/verify`;
  const mail = process.env.GMAIL_ID;
  const mailOptions = {
    from: process.env.GMAIL_ID,
    to: email,
    subject: "Email Verification",
    generateTextFromHTML: true,
    html: `
      <h2>Hi ${email}</h2>
      <h3>Please Verify your mail </h3>
      <p>Click <a href="${link}?email=${email}">here</a> to verify your email.</p>
      <h4>Thank you . </h4>
      <h5>Contact Developer <a href="mailto:${mail}">${mail}</a> </h5>
      `,
  };
  try {
    await transporter.sendMail(mailOptions);
    console.log("Sent email ", email);
  } catch (error) {
    console.log("Error ", error);
  }
};

exports.resetEmail = async (email, link) => {
  let transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_ID,
      pass: process.env.GMAIL_PASS,
    },
  });
  const mail = process.env.GMAIL_ID;
  const mailOptions = {
    from: process.env.GMAIL_ID,
    to: email,
    subject: "Reset Password",
    generateTextFromHTML: true,
    html: `
      <h2>Hi ${email}</h2>
      <h3>Reset Your Password </h3>
      <p>Click <a href="${link}">here</a> to reset .</p>
      <h4>Thank you . </h4>
      <h5>Contact Developer <a href="mailto:${mail}">${mail}</a> </h5>
      `,
  };
  try {
    await transporter.sendMail(mailOptions);
    console.log("Sent email ", email);
  } catch (error) {
    console.log("Error ", error);
  }
};

exports.sendOtp = async (email,otp) => {
  let transporter = nodemailer.createTransport({
    service:"gmail",
    auth:{
      user:process.env.GMAIL_ID,
      pass:process.env.GMAIL_PASS,
    }
  }) 
  const mail = process.env.GMAIL_ID;
  const mailOptions = {
    from:process.env.GMAIL_ID,
    to:email,
    subject: "Your OTP Code",
    html: `
        <h2>Hi ${email},</h2>
        <h3>Your OTP Code is: <strong>${otp}</strong></h3>
        <p>Please use this code to complete your verification process.</p>
        <h4>Thank you!</h4>
        <h5>Contact Developer: <a href="mailto:${mail}">${mail}</a></h5>
      `,
  };
  try {
    await transporter.sendMail(mailOptions);
    console.log("OTP sent to " ,email);
    return true;
  } catch (error) {
    // No `res` here: this is a helper, not a route handler. Log and report failure
    // (same as resetEmail) so signup doesn't crash; the user can request a new OTP.
    console.log("OTP email failed ", error);
    return false;
  }
}