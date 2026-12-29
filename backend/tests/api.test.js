process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-characters-long';
process.env.JWT_EXPIRES_IN = '1h';

const jwt = require('jsonwebtoken');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

const app = require('../src/app');
const User = require('../src/models/User');
const Event = require('../src/models/Event');
const Booking = require('../src/models/Booking');

let replSet;

const futureIso = (daysAhead = 7) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

const pastDate = (daysAgo = 3) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

const registerAndLogin = async ({ name, email, password = 'Password123!' }) => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });

  expect(res.status).toBe(201);
  return {
    token: res.body.data.token,
    user: res.body.data.user,
  };
};

const createAdminAndLogin = async (email = 'admin@test.com', password = 'AdminPassword123!') => {
  await User.create({
    name: 'Test Admin',
    email,
    password,
    role: 'admin',
  });

  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password });

  expect(res.status).toBe(200);
  return {
    token: res.body.data.token,
    user: res.body.data.user,
  };
};

const createFutureEvent = async (adminToken, overrides = {}) => {
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      title: 'Tech Summit 2027',
      description: 'Annual developer summit covering web, cloud, and AI.',
      date: futureIso(10),
      venue: 'Convention Center Hall A',
      totalSeats: 5,
      ...overrides,
    });

  expect(res.status).toBe(201);
  return res.body.data.event;
};

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  const uri = replSet.getUri();
  await mongoose.connect(uri);
  await Promise.all([User.init(), Event.init(), Booking.init()]);
});

afterEach(async () => {
  await Promise.all([
    Booking.deleteMany({}),
    Event.deleteMany({}),
    User.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) {
    await replSet.stop();
  }
});

describe('Authentication & Authorization', () => {
  test('registers a new user with hashed password and forced user role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'Password123!',
      role: 'admin', // Attempted privilege escalation
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe('user');
    expect(res.body.data.user.password).toBeUndefined();

    const dbUser = await User.findOne({ email: 'alice@example.com' }).select('+password');
    expect(dbUser).not.toBeNull();
    expect(dbUser.role).toBe('user');
    expect(dbUser.password).not.toBe('Password123!');
    expect(dbUser.password.startsWith('$2')).toBe(true);
  });

  test('rejects duplicate email registration with 409', async () => {
    await registerAndLogin({ name: 'Bob', email: 'bob@example.com' });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Bob Clone',
      email: 'BOB@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('validates registration fields (short password & bad email)', async () => {
    const badEmail = await request(app).post('/api/auth/register').send({
      name: 'Bad Email',
      email: 'not-an-email',
      password: 'Password123!',
    });
    expect(badEmail.status).toBe(400);

    const shortPass = await request(app).post('/api/auth/register').send({
      name: 'Short Pass',
      email: 'short@example.com',
      password: '123',
    });
    expect(shortPass.status).toBe(400);
  });

  test('logs in with correct credentials and excludes password hash', async () => {
    await registerAndLogin({
      name: 'Carol',
      email: 'carol@example.com',
      password: 'StrongPassword1!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'carol@example.com',
      password: 'StrongPassword1!',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe('carol@example.com');
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('rejects login with incorrect credentials with 401', async () => {
    await registerAndLogin({
      name: 'Dave',
      email: 'dave@example.com',
      password: 'CorrectPassword1!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'dave@example.com',
      password: 'WrongPassword1!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('rejects invalid and expired JWT tokens with 401', async () => {
    const invalidRes = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', 'Bearer not.a.real.token');
    expect(invalidRes.status).toBe(401);

    const user = await User.create({
      name: 'Expired User',
      email: 'expired@example.com',
      password: 'Password123!',
      role: 'user',
    });
    const expiredToken = jwt.sign(
      { sub: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '-1s' }
    );
    const expiredRes = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.message).toMatch(/expired/i);
  });
});

describe('Events Management & Public Listing', () => {
  test('normal user cannot create or update events (403)', async () => {
    const admin = await createAdminAndLogin();
    const user = await registerAndLogin({ name: 'Regular', email: 'regular@example.com' });
    const event = await createFutureEvent(admin.token);

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        title: 'Unauthorized Event',
        description: 'Should fail',
        date: futureIso(5),
        venue: 'Nowhere',
        totalSeats: 10,
      });
    expect(createRes.status).toBe(403);

    const updateRes = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ title: 'Hacked Title' });
    expect(updateRes.status).toBe(403);
  });

  test('admin can create events and rejects past date or invalid seats', async () => {
    const admin = await createAdminAndLogin();

    const validEvent = await createFutureEvent(admin.token, { totalSeats: 25 });
    expect(validEvent.totalSeats).toBe(25);
    expect(validEvent.bookedSeats).toBe(0);
    expect(validEvent.availableSeats).toBe(25);

    const pastRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'Past Event',
        description: 'Already happened',
        date: pastDate(2).toISOString(),
        venue: 'Old Hall',
        totalSeats: 10,
      });
    expect(pastRes.status).toBe(400);

    const zeroSeatsRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'Zero Seats',
        description: 'Invalid seats',
        date: futureIso(5),
        venue: 'Hall',
        totalSeats: 0,
      });
    expect(zeroSeatsRes.status).toBe(400);

    const floatSeatsRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'Float Seats',
        description: 'Invalid seats',
        date: futureIso(5),
        venue: 'Hall',
        totalSeats: 4.5,
      });
    expect(floatSeatsRes.status).toBe(400);
  });

  test('admin cannot modify bookedSeats directly or reduce totalSeats below bookedSeats', async () => {
    const admin = await createAdminAndLogin();
    const user1 = await registerAndLogin({ name: 'U1', email: 'u1@example.com' });
    const user2 = await registerAndLogin({ name: 'U2', email: 'u2@example.com' });
    const event = await createFutureEvent(admin.token, { totalSeats: 3 });

    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user1.token}`);
    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user2.token}`);

    const directBookedRes = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ bookedSeats: 0 });
    expect(directBookedRes.status).toBe(400);

    const reduceRes = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ totalSeats: 1 });
    expect(reduceRes.status).toBe(409);

    const validUpdateRes = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ title: 'Updated Summit', totalSeats: 5 });
    expect(validUpdateRes.status).toBe(200);
    expect(validUpdateRes.body.data.event.title).toBe('Updated Summit');
    expect(validUpdateRes.body.data.event.totalSeats).toBe(5);
    expect(validUpdateRes.body.data.event.bookedSeats).toBe(2);
    expect(validUpdateRes.body.data.event.availableSeats).toBe(3);
  });

  test('public can list upcoming events with search, pagination, and past event exclusion', async () => {
    const admin = await createAdminAndLogin();
    await createFutureEvent(admin.token, { title: 'Rock Concert Night', date: futureIso(2) });
    await createFutureEvent(admin.token, { title: 'Jazz Concert Live', date: futureIso(4) });
    await createFutureEvent(admin.token, { title: 'Design Workshop', date: futureIso(6) });
    await Event.create({
      title: 'Expired Concert',
      description: 'Already finished',
      date: pastDate(5),
      venue: 'Past Venue',
      totalSeats: 100,
      bookedSeats: 10,
    });

    const listRes = await request(app).get('/api/events?page=1&limit=2');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.events).toHaveLength(2);
    expect(listRes.body.data.pagination).toEqual({
      totalEvents: 3,
      currentPage: 1,
      totalPages: 2,
      limit: 2,
    });
    expect(listRes.body.data.events[0].availableSeats).toBeDefined();

    const searchRes = await request(app).get('/api/events?search=concert');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.events).toHaveLength(2);
    expect(searchRes.body.data.events.every((e) => !e.isPast)).toBe(true);

    const includePastRes = await request(app).get('/api/events?search=concert&includePast=true');
    expect(includePastRes.status).toBe(200);
    expect(includePastRes.body.data.events).toHaveLength(3);
    expect(includePastRes.body.data.events.some((e) => e.isPast)).toBe(true);
  });
});

describe('Booking, Cancellation & Concurrency Control', () => {
  test('user can book an available seat and view only their own bookings', async () => {
    const admin = await createAdminAndLogin();
    const user1 = await registerAndLogin({ name: 'User One', email: 'one@example.com' });
    const user2 = await registerAndLogin({ name: 'User Two', email: 'two@example.com' });
    const event = await createFutureEvent(admin.token, { totalSeats: 5 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user1.token}`);

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.booking.status).toBe('active');
    expect(bookRes.body.data.booking.event.bookedSeats).toBe(1);
    expect(bookRes.body.data.booking.event.availableSeats).toBe(4);

    const user1Bookings = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${user1.token}`);
    expect(user1Bookings.status).toBe(200);
    expect(user1Bookings.body.data.bookings).toHaveLength(1);
    expect(user1Bookings.body.data.bookings[0].event.title).toBe(event.title);

    const user2Bookings = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${user2.token}`);
    expect(user2Bookings.status).toBe(200);
    expect(user2Bookings.body.data.bookings).toHaveLength(0);
  });

  test('user cannot book the same event twice (409)', async () => {
    const admin = await createAdminAndLogin();
    const user = await registerAndLogin({ name: 'Repeat', email: 'repeat@example.com' });
    const event = await createFutureEvent(admin.token, { totalSeats: 5 });

    const first = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user.token}`);
    expect(first.status).toBe(201);

    const second = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user.token}`);
    expect(second.status).toBe(409);
    expect(second.body.message).toMatch(/already have an active booking/i);

    const dbEvent = await Event.findById(event.id);
    expect(dbEvent.bookedSeats).toBe(1);
  });

  test('user cannot book past events (400) or non-existent events (404) or full events (409)', async () => {
    const admin = await createAdminAndLogin();
    const user1 = await registerAndLogin({ name: 'U1', email: 'u1b@example.com' });
    const user2 = await registerAndLogin({ name: 'U2', email: 'u2b@example.com' });

    const pastEvent = await Event.create({
      title: 'Past Event',
      description: 'Gone',
      date: pastDate(1),
      venue: 'History Hall',
      totalSeats: 10,
      bookedSeats: 0,
    });

    const pastBookRes = await request(app)
      .post(`/api/events/${pastEvent._id}/book`)
      .set('Authorization', `Bearer ${user1.token}`);
    expect(pastBookRes.status).toBe(400);

    const fakeId = new mongoose.Types.ObjectId();
    const missingRes = await request(app)
      .post(`/api/events/${fakeId}/book`)
      .set('Authorization', `Bearer ${user1.token}`);
    expect(missingRes.status).toBe(404);

    const singleSeatEvent = await createFutureEvent(admin.token, { totalSeats: 1 });
    const okRes = await request(app)
      .post(`/api/events/${singleSeatEvent.id}/book`)
      .set('Authorization', `Bearer ${user1.token}`);
    expect(okRes.status).toBe(201);

    const fullRes = await request(app)
      .post(`/api/events/${singleSeatEvent.id}/book`)
      .set('Authorization', `Bearer ${user2.token}`);
    expect(fullRes.status).toBe(409);
    expect(fullRes.body.message).toMatch(/no seats available/i);
  });

  test('invalid ObjectId returns 400', async () => {
    const user = await registerAndLogin({ name: 'IdCheck', email: 'idcheck@example.com' });

    const bookRes = await request(app)
      .post('/api/events/not-an-object-id/book')
      .set('Authorization', `Bearer ${user.token}`);
    expect(bookRes.status).toBe(400);

    const cancelRes = await request(app)
      .patch('/api/bookings/not-an-object-id/cancel')
      .set('Authorization', `Bearer ${user.token}`);
    expect(cancelRes.status).toBe(400);
  });

  test('user can cancel own booking, cannot cancel twice, cannot cancel others, and can rebook', async () => {
    const admin = await createAdminAndLogin();
    const owner = await registerAndLogin({ name: 'Owner', email: 'owner@example.com' });
    const other = await registerAndLogin({ name: 'Other', email: 'other@example.com' });
    const event = await createFutureEvent(admin.token, { totalSeats: 1 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.data.booking.id;

    // Unauthorized user cannot cancel
    const forbiddenRes = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${other.token}`);
    expect(forbiddenRes.status).toBe(403);

    // Missing booking returns 404
    const notFoundRes = await request(app)
      .patch(`/api/bookings/${new mongoose.Types.ObjectId()}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(notFoundRes.status).toBe(404);

    // Owner cancels -> seat released
    const cancelRes = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.booking.status).toBe('cancelled');
    expect(cancelRes.body.data.booking.event.bookedSeats).toBe(0);
    expect(cancelRes.body.data.booking.event.availableSeats).toBe(1);

    // Double cancel returns 409
    const doubleCancelRes = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(doubleCancelRes.status).toBe(409);

    // Same user can rebook after cancelling
    const rebookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(rebookRes.status).toBe(201);
    expect(rebookRes.body.data.booking.status).toBe('active');
    expect(rebookRes.body.data.booking.event.bookedSeats).toBe(1);

    const activeCount = await Booking.countDocuments({ event: event.id, status: 'active' });
    const cancelledCount = await Booking.countDocuments({ event: event.id, status: 'cancelled' });
    expect(activeCount).toBe(1);
    expect(cancelledCount).toBe(1);
  });

  test('CONCURRENCY: 10 simultaneous requests for 1 remaining seat -> exactly 1 succeeds', async () => {
    const admin = await createAdminAndLogin();
    const event = await createFutureEvent(admin.token, { totalSeats: 1 });

    const users = await Promise.all(
      Array.from({ length: 10 }, (_, idx) =>
        registerAndLogin({
          name: `Racer ${idx}`,
          email: `racer${idx}@example.com`,
        })
      )
    );

    const responses = await Promise.all(
      users.map((u) =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${u.token}`)
      )
    );

    const succeeded = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(succeeded).toHaveLength(1);
    expect(conflicts).toHaveLength(9);

    const dbEvent = await Event.findById(event.id);
    expect(dbEvent.bookedSeats).toBe(1);

    const activeBookings = await Booking.countDocuments({ event: event.id, status: 'active' });
    expect(activeBookings).toBe(1);
  });

  test('CONCURRENCY: 12 simultaneous requests for 3 seats -> exactly 3 succeed and bookedSeats === 3', async () => {
    const admin = await createAdminAndLogin();
    const event = await createFutureEvent(admin.token, { totalSeats: 3 });

    const users = await Promise.all(
      Array.from({ length: 12 }, (_, idx) =>
        registerAndLogin({
          name: `Crowd ${idx}`,
          email: `crowd${idx}@example.com`,
        })
      )
    );

    const responses = await Promise.all(
      users.map((u) =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${u.token}`)
      )
    );

    const succeeded = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(succeeded).toHaveLength(3);
    expect(conflicts).toHaveLength(9);

    const dbEvent = await Event.findById(event.id);
    expect(dbEvent.bookedSeats).toBe(3);

    const activeBookings = await Booking.countDocuments({ event: event.id, status: 'active' });
    expect(activeBookings).toBe(3);
  });

  test('CONCURRENCY: same user sends 5 simultaneous booking requests -> only 1 succeeds and seat count is 1', async () => {
    const admin = await createAdminAndLogin();
    const event = await createFutureEvent(admin.token, { totalSeats: 5 });
    const user = await registerAndLogin({ name: 'Double Clicker', email: 'double@example.com' });

    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${user.token}`)
      )
    );

    const succeeded = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(succeeded).toHaveLength(1);
    expect(conflicts).toHaveLength(4);

    const dbEvent = await Event.findById(event.id);
    expect(dbEvent.bookedSeats).toBe(1);

    const activeBookings = await Booking.countDocuments({
      event: event.id,
      user: user.user.id,
      status: 'active',
    });
    expect(activeBookings).toBe(1);
  });
});
