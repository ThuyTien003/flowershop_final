import { OAuth2Client } from "google-auth-library";
import User from "../../models/admin/user.model.js";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const googleLogin = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: "Thiếu mã thông báo Google" });

    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const email = payload.email;
    const name = payload.name;

    let user = await User.findByEmail(email);

    // Nếu chưa có → tạo mới
    if (!user) {
      user = await User.create({
        username: email,
        email,
        password: crypto.randomUUID(),
        full_name: name,
        role: 'user',
        auth_provider: 'google',
        google_id: payload.sub
      }); // thêm

    }

    const jwtToken = User.generateToken(user);

    const { password_hash, ...userWithoutPassword } = user;

    return res.json({
      message: "Đăng nhập Google thành công",
      user: userWithoutPassword,
      token: jwtToken,
    });

  } catch (err) {
    console.error("Lỗi đăng nhập Google:", err);
    res.status(500).json({ message: "Đăng nhập Google thất bại" });
  }
};
