require('dotenv').config();

const mongoose = require('mongoose');

const connectDatabase = require('../server/config/database');
const User = require('../server/models/user');

const targetEmail = 'palraj.test2026@example.com'.trim().toLowerCase();

async function promoteUser() {
  try {
    await connectDatabase();

    const matchingUsers = await User.find({ email: targetEmail })
      .select('_id email role')
      .lean();

    if (matchingUsers.length !== 1) {
      throw new Error('Expected exactly one matching account');
    }

    const result = await User.updateOne(
      {
        _id: matchingUsers[0]._id,
        email: targetEmail
      },
      {
        $set: { role: 'admin' }
      },
      {
        runValidators: true,
        timestamps: false,
        upsert: false
      }
    );

    if (result.matchedCount !== 1) {
      throw new Error('The account update did not match exactly one user');
    }

    const verifiedUser = await User.findOne({
      _id: matchingUsers[0]._id,
      email: targetEmail
    })
      .select('email role')
      .lean();

    if (!verifiedUser || verifiedUser.role !== 'admin') {
      throw new Error('Role verification failed');
    }

    console.log(JSON.stringify({
      email: verifiedUser.email,
      role: verifiedUser.role,
      status: 'admin promotion verified'
    }));
  } finally {
    await mongoose.disconnect();
  }
}

promoteUser().catch(() => {
  console.error('Admin promotion did not complete');
  process.exitCode = 1;
});
