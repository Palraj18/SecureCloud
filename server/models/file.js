const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    originalFilename: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255
    },
    storagePath: {
      type: String,
      required: true,
      unique: true,
    },
    mimeType: {
      type: String,
      required: true,
      maxlength: 127
    },
    size: {
      type: Number,
      required: true,
      min: 1,
      max: 50 * 1024 * 1024
    },
    versions: {
      type: [
        {
          originalFilename: {
            type: String,
            required: true,
            trim: true,
            maxlength: 255
          },
          storagePath: {
            type: String,
            required: true
          },
          size: {
            type: Number,
            required: true,
            min: 1,
            max: 50 * 1024 * 1024
          },
          mimeType: {
            type: String,
            required: true,
            maxlength: 127
          },
          versionNumber: {
            type: Number,
            required: true,
            min: 1
          },
          uploadedAt: {
            type: Date,
            required: true,
            default: Date.now
          },
          uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
          }
        }
      ],
      default: []
    },
    currentVersionNumber: {
      type: Number,
      min: 1
    },
    sharedWith: {
      type: [
        {
          user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
          },
          permission: {
            type: String,
            enum: ['read', 'download'],
            required: true
          },
          expiresAt: {
            type: Date,
            default: null
          },
          createdAt: {
            type: Date,
            default: Date.now
          }
        }
      ],
      default: []
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('File', fileSchema);