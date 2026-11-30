const User = require("../model/auth/registerUser.model");
const bcrypt = require("bcrypt");

const SALT_ROUNDS = 10;

module.exports = {
  registerEmployee: async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).send({
          code: "400",
          message: "User's Email and Password are Required!",
        });
      }

      const normalizedEmail = email.toLowerCase().trim();

      const foundByEmail = await User.findOne({ email: normalizedEmail });

      if (foundByEmail) {
        return res.status(409).send({
          code: "409",
          message: "User is already registered with this email",
        });
      }

      const hashPassword = await bcrypt.hash(password, SALT_ROUNDS);

      await User.create({
        email: normalizedEmail,
        password: hashPassword,
      });

      return res.status(201).send({
        code: "201",
        message: "User registered successfully",
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message: "An employee already exists with this email",
        });
      }
      return res.status(500).send({
        code: "500",
        message: "Internal Server Error",
        info: error.message,
      });
    }
  },
};
