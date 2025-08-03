import mongoose from 'mongoose';

const articleSchema = new mongoose.Schema({
  id: { type: String, required: true },       
  title: { type: String, required: true, trim: true },
  content: { type: String, required: true }
}, { _id: false }); 

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  username: { type: String, required: true, unique: true, trim: true }, 
  password: { type: String, required: true },
  articles: { type: [articleSchema], default: [] },
  photo: { type: String, default: '' },
  bio: { type: String, default: '' },
  age: { type: Number, min: 0 },
  resetToken: { type: String, default: null },
  resetTokenExp: { type: Date, default: null },
  googleId: { type: String, default: null }
}, {
  collection: 'users',
  timestamps: true 
});

const User = mongoose.model('User', userSchema);

export default User;
