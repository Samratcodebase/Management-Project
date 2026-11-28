import mongoose from 'mongoose'

const appSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'materank',
    },
    live: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  { timestamps: true },
)

export default mongoose.model('AppSetting', appSettingSchema)
