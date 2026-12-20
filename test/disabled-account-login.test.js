const assert = require('node:assert/strict');
const Module = require('node:module');
const test = require('node:test');

const controllerPath = require.resolve('../server/controllers/auth-controller');
const email = 'disabled@example.com';
const user = {
  _id: { toString: () => 'aaaaaaaaaaaaaaaaaaaaaaaa' },
  name: 'Disabled User',
  email,
  role: 'user',
  isActive: false,
  password: 'mock-password-hash'
};

let passwordVerified = false;
let activityCalls = 0;
const User = {
  findOne(query) {
    assert.deepEqual(query, { email });
    return {
      async select(selection) {
        assert.equal(selection, '+password');
        return user;
      }
    };
  }
};
const bcrypt = {
  async compare(password, passwordHash) {
    passwordVerified = password === 'correct-password' && passwordHash === user.password;
    return passwordVerified;
  },
  async hash() {
    throw new Error('Registration is outside this test');
  }
};
const activityService = {
  async recordActivity() {
    activityCalls += 1;
  }
};

const originalLoad = Module._load;
Module._load = function loadWithAuthenticationStubs(request, parent, isMain) {
  if (parent?.filename === controllerPath) {
    if (request === 'bcrypt') return bcrypt;
    if (request === '../models/user') return User;
    if (request === '../services/activity-service') return activityService;
  }

  return originalLoad.call(this, request, parent, isMain);
};

const { login } = require(controllerPath);
Module._load = originalLoad;

function makeResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test('disabled user with a valid password is rejected before session creation', async () => {
  passwordVerified = false;
  activityCalls = 0;
  let regenerateCalls = 0;
  let saveCalls = 0;
  let forwardedError;

  const request = {
    body: { email, password: 'correct-password' },
    session: {
      regenerate() {
        regenerateCalls += 1;
      },
      save() {
        saveCalls += 1;
      }
    }
  };
  const response = makeResponse();

  await login(request, response, (error) => {
    forwardedError = error;
  });

  assert.equal(forwardedError, undefined);
  assert.equal(passwordVerified, true);
  assert.equal(response.statusCode, 403);
  assert.deepEqual(response.body, { error: 'Account is disabled' });
  assert.equal(regenerateCalls, 0);
  assert.equal(saveCalls, 0);
  assert.equal(request.session.userId, undefined);
  assert.equal(activityCalls, 0);
});
