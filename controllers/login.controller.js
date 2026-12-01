const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../model/auth/registerUser.model");

module.exports = {
  handleLoginUser: async (req, res) => {
    try {
      const httpOrigin = {
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000, // 1 day
        sameSite: "None",
        secure: true,
      };

      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).send({
          code: "400",
          message: "User's Email and Password are Required!",
        });
      }

      if (!email.includes("@")) {
        return res.status(400).send({
          code: "400",
          message: "Email is not in a valid Format, it should includes @",
        });
      }

      const foundUser = await User.findOne({ email: email }).select('+password');

      /**
       * findone always return true (if found) or false(if not found), not an array
       * so we can check it like if(foundUser)
       */
      if (!foundUser) {
        return res.status(401).send({
          code: "401",
          message: "Email or Password is Invalid",
        });
      }

        const isMatch = await bcrypt.compare(password, foundUser.password);
        
        if (isMatch) {
          const accessToken = jwt.sign(
            { id: foundUser._id, email: foundUser.email }, // avoid sensitive data here
            process.env.ACCESS_SECRET_TOKEN,
            { expiresIn: "15m", algorithm: "HS256" },
          );

          const refreshToken = jwt.sign(
            { id: foundUser._id, email: foundUser.email },
            process.env.REFRESH_SECRET_TOKEN,
            { expiresIn: "1d", algorithm: "HS256" },
          );

           await User.updateOne({ _id: foundUser._id }, { refreshToken });

          // save the refreshtoken in the cookie
          res.cookie("refreshToken" , refreshToken , httpOrigin);
          return res.status(200).send({
            code: "200",
            accessToken,
            message: "User Logged In Successfully ..",
          });
        } else {
          return res.status(401).send({
            code: "401",
            message: "Email or Password is invalid",
          });
        }
    } catch (error) {
      return res.status(500).send({
        code: "500",
        message: "Internal Server Error",
      });
    }
  },
};
