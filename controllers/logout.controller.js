const User = require("../model/auth/registerUser.model");

module.exports = {
  handleLogoutUser: async (req, res) => {
    try {
      const cookieOptions = {
        httpOnly: true,
        sameSite: "None",
        secure: true,
      };

      const refreshToken = req.cookies?.refreshToken;

      // no cookie it means user is already logged out
      if (!refreshToken) {
        res.clearCookie("refreshToken", cookieOptions);
        return res.status(204).send();
      }

      // removed token from db
      await User.updateOne({ refreshToken }, { $unset: { refreshToken: "" } });

     
      res.clearCookie("refreshToken", cookieOptions);

      return res.status(200).send({
        code: "200",
        message: "User Logged Out Successfully ..",
      });
    } catch (error) {
      return res.status(500).send({
        code: "500",
        message: "Internal Server Error",
      });
    }
  },
};
