import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
  originalName: String,
  filename: String,
  mimetype: String,
  size: Number,
  url: String,
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  uploadedAt: Date,
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course'
  }
});

export default mongoose.model('File', fileSchema);
