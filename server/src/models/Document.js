const mongoose = require('mongoose');

const CATEGORIES = ['Identity', 'Education', 'Finance', 'Medical',
                    'Property', 'Vehicle', 'Insurance', 'Other'];

const documentSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: [true, 'Title is required'], trim: true,
             maxlength: [100, 'Title cannot exceed 100 characters'] },
    category: {
      type: String, default: 'Other',
      enum: { values: CATEGORIES, message: `Category must be one of: ${CATEGORIES.join(', ')}` },
    },
    description: { type: String, trim: true, default: '',
                   maxlength: [500, 'Description cannot exceed 500 characters'] },
    tags: {
      type: [String], default: [],
      validate: { validator: (arr) => arr.length <= 10, message: 'Maximum 10 tags allowed' },
    },
    expiryDate: { type: Date, default: null },
    file: {
      originalName: { type: String, required: true },
      storedName:   { type: String, required: true },
      mimeType:     { type: String, required: true },
      size:         { type: Number, required: true },
    },
  },
  { timestamps: true }
);

documentSchema.index({ owner: 1, category: 1 });
documentSchema.index({ owner: 1, expiryDate: 1 });

module.exports = mongoose.model('Document', documentSchema);
module.exports.CATEGORIES = CATEGORIES;