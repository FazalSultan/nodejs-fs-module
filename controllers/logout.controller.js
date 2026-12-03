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

      // Cookie nahi hai, matlab already logged out
      if (!refreshToken) {
        res.clearCookie("refreshToken", cookieOptions);
        return res.status(204).send();
      }

      // DB se token hata do (user mile ya na mile, koi farq nahi)
      await User.updateOne({ refreshToken }, { $unset: { refreshToken: "" } });

      // Cookie hamesha clear karo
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
