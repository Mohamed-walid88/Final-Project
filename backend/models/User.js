const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: function () {
        return this.role === "student";
      },
      trim: true,
    },

    passwordHash: {
      type: String,
      select: false,
    },

    password: {
      type: String,
      select: false,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    role: {
      type: String,
      enum: ["student", "organizer", "admin"],
      default: "student",
    },

    avatar: {
      type: String,
      trim: true,
      default: "",
    },
    avatarPublicId: {
      type: String,
      default: "",
      select: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index(
  { id: 1 },
  {
    unique: true,
    partialFilterExpression: { id: { $type: "string" } },
    name: "student_id_unique",
  }
);

userSchema.pre("validate", function () {
  if (this.isNew && !this.passwordHash && !this.password) {
    this.invalidate("passwordHash", "Password is required");
  }

  if (this.password && this.password.length < 6) {
    this.invalidate("password", "Password must be at least 6 characters");
  }
});

userSchema.pre("save", async function () {
  if (this.isModified("password") && this.password) {
    this.passwordHash = await bcrypt.hash(this.password, 10);
    this.password = undefined;
  }
});

userSchema.methods.comparePassword = async function (plainPassword) {
  const storedHash = this.passwordHash || this.password;
  if (!storedHash) return false;

  const matches = await bcrypt.compare(plainPassword, storedHash);

  // Upgrade records created by the original schema after a successful login.
  if (matches && !this.passwordHash && this.password) {
    this.passwordHash = this.password;
    this.password = undefined;
    await this.save();
  }

  return matches;
};

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
