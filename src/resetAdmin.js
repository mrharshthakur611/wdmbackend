const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const { connectMongo } = require("./config/db");
const User = require("./models/User");

async function resetAdmin() {
  await connectMongo();
  let admin = await User.findOne({ isAdmin: true });
  if (!admin) {
    admin = new User({
        name: "Admin",
        email: "admin@example.com",
        password: "Password123!",
        isAdmin: true
    });
  } else {
    admin.password = "Password123!";
  }
  await admin.save();
  console.log(`✅ Admin account credentials:
Email: ${admin.email}
Password: Password123!`);
  process.exit(0);
}
resetAdmin().catch(err => {
    console.error(err);
    process.exit(1);
});
