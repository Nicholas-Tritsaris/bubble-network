import bcrypt from 'bcryptjs';
import { db, initDb } from './db.js';

export async function seed() {
  initDb();

  console.log('Seeding database...');

  // Clear existing tables
  db.exec(`
    DELETE FROM audit_logs;
    DELETE FROM events;
    DELETE FROM incidents;
    DELETE FROM firmware_releases;
    DELETE FROM device_commands;
    DELETE FROM bbots;
    DELETE FROM friendships;
    DELETE FROM user_interests;
    DELETE FROM interests;
    DELETE FROM user_preferences;
    DELETE FROM users;
    DELETE FROM media_items;
  `);

  const passwordHash = await bcrypt.hash('Bubble2026!', 10);
  const now = new Date().toISOString();

  // 1. Seed Demo Accounts & 100 Users
  const demoUsers = [
    { id: 'usr-admin', username: 'admin', displayName: 'Bubble Admin', email: 'admin@bubble.local', role: 'ADMIN' },
    { id: 'usr-operator', username: 'operator', displayName: 'Bubble Operator', email: 'operator@bubble.local', role: 'OPERATOR' },
    { id: 'usr-support', username: 'support', displayName: 'Bubble Support', email: 'support@bubble.local', role: 'SUPPORT' },
    { id: 'usr-demo', username: 'demo', displayName: 'Barney Pudowski', email: 'demo@bubble.local', role: 'USER' }
  ];

  const firstNames = ['Alex', 'Barney', 'Savannah', 'Rich', 'Noah', 'Marc', 'Babs', 'Donka', 'Graham', 'Andrew', 'Chloe', 'Mia', 'Lucas', 'Ethan', 'Zoe', 'Emma', 'Oliver', 'Ava', 'Liam', 'Sophia'];
  const lastNames = ['Smith', 'Pudowski', 'Meades', 'Belcher', 'Thomas', 'Wydell', 'Davis', 'Wilson', 'Taylor', 'Anderson', 'Thomas', 'Jackson', 'White', 'Harris', 'Martin', 'Thompson', 'Garcia', 'Martinez'];

  const insertUser = db.prepare(`
    INSERT INTO users (id, username, displayName, email, passwordHash, role, avatarUrl, ageCategory, status, createdAt, updatedAt, lastSeenAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?)
  `);

  const insertPref = db.prepare(`
    INSERT INTO user_preferences (id, userId, interests, favoriteGames, favoriteMusic, favoriteMedia, personalityTraits, preferredActivities, privacySettings, bbotNickname, voicePreference, profileVersion)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, '{}', ?, 'Friendly', 1)
  `);

  // Insert explicit demo users first
  for (const u of demoUsers) {
    insertUser.run(u.id, u.username, u.displayName, u.email, passwordHash, u.role, `https://api.dicebear.com/7.x/bottts/svg?seed=${u.username}`, 'Teens', now, now, now);
    insertPref.run(`pref-${u.id}`, u.id, JSON.stringify(['Gaming', 'Minecraft', 'Music']), JSON.stringify(['Bubble Match', 'Bubble Run']), JSON.stringify(['Pop', 'Synthwave']), JSON.stringify(['B-Bot Shorts']), JSON.stringify(['Curious', 'Friendly']), JSON.stringify(['Gaming', 'Coding']), `${u.displayName}'s B-Bot`);
  }

  // Generate total 100 users
  const generatedUsersCount = 96;
  for (let i = 1; i <= generatedUsersCount; i++) {
    const fn = firstNames[i % firstNames.length];
    const ln = lastNames[i % lastNames.length];
    const username = `${fn.toLowerCase()}${ln.toLowerCase()}${i}`;
    const id = `usr-gen-${i}`;
    const displayName = `${fn} ${ln}`;
    const email = `${username}@bubble.local`;

    insertUser.run(id, username, displayName, email, passwordHash, 'USER', `https://api.dicebear.com/7.x/bottts/svg?seed=${username}`, i % 2 === 0 ? 'Teens' : 'Kids', now, now, now);

    insertPref.run(
      `pref-${id}`,
      id,
      JSON.stringify(['Gaming', 'Music', 'Science', 'Sports', 'Art'][i % 5] ? [['Gaming', 'Minecraft'], ['Music', 'Pop'], ['Science', 'Robotics'], ['Sports', 'Football'], ['Art', 'Drawing']][i % 5] : ['Gaming']),
      JSON.stringify(['Bubble Run', 'Trivia Bubble']),
      JSON.stringify(['Electro', 'Pop']),
      JSON.stringify(['Animated Movies']),
      JSON.stringify(['Outgoing', 'Creative']),
      JSON.stringify(['Biking', 'Gaming']),
      `${fn}'s Bot`
    );
  }

  // 2. Seed 250 Fictional Interests
  const categories = ['Gaming', 'Music', 'Sports', 'Science & Tech', 'Arts & Crafts', 'Entertainment', 'Hobbies'];
  const baseInterests = ['Minecraft', 'Roblox', 'Bubble Match', 'Bubble Run', 'Friend Finder', 'Trivia Bubble', 'Memory Bubble', 'Space Racing', 'Synthwave', 'Pop Hits', 'Guitar', 'Drums', 'Football', 'Basketball', 'Skateboarding', 'Swimming', 'Robotics', 'Coding', 'Astronomy', 'AI', 'Drawing', 'Painting', '3D Modeling', 'Digital Art', 'Anime', 'Cartoons', 'Comics', 'Cooking', 'Gardening', 'Chess', 'Photography'];

  const insertInterest = db.prepare(`INSERT INTO interests (id, name, category, createdAt) VALUES (?, ?, ?, ?)`);
  const insertUserInterest = db.prepare(`INSERT INTO user_interests (userId, interestId, weight, source) VALUES (?, ?, ?, 'user_selected')`);

  const interestIds: string[] = [];
  let interestCounter = 1;

  for (const cat of categories) {
    for (let j = 1; j <= 36; j++) {
      if (interestCounter > 250) break;
      const baseName = baseInterests[(interestCounter - 1) % baseInterests.length];
      const name = interestCounter <= baseInterests.length ? baseName : `${baseName} ${Math.ceil(interestCounter / baseInterests.length)}`;
      const id = `int-${interestCounter}`;
      insertInterest.run(id, name, cat, now);
      interestIds.push(id);
      interestCounter++;
    }
  }

  // Assign user interests
  const allUsers = db.prepare(`SELECT id FROM users`).all() as { id: string }[];
  for (const user of allUsers) {
    // Each user gets 3-6 interests
    const count = 3 + (user.id.length % 4);
    for (let k = 0; k < count; k++) {
      const interestId = interestIds[(user.id.charCodeAt(user.id.length - 1) * 7 + k * 13) % interestIds.length];
      try {
        insertUserInterest.run(user.id, interestId, Math.min(1.0, 0.5 + (k * 0.1)));
      } catch {
        // ignore duplicate primary key
      }
    }
  }

  // 3. Seed 10 Firmware Versions
  const insertFirmware = db.prepare(`
    INSERT INTO firmware_releases (id, version, releaseName, releaseNotes, checksum, supportedModels, rolloutPercentage, status, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (let v = 1; v <= 10; v++) {
    const versionStr = `v${v}.0.0`;
    const status = v === 10 ? 'ROLLOUT' : (v === 9 ? 'COMPLETED' : 'STAGED');
    insertFirmware.run(
      `fw-${v}`,
      versionStr,
      `BubbleOS ${v}.0 Horizon`,
      `Performance stability, improved companion AI, battery efficiency fixes for ${versionStr}`,
      `sha256-checksum-v${v}`,
      JSON.stringify(['BB-2021', 'BB-2022', 'BB-2026', 'R0NB1NT5CAT5CO']),
      v === 10 ? 42 : 100,
      status,
      now
    );
  }

  // 4. Seed 100 B-Bots (including Ron)
  const insertBBot = db.prepare(`
    INSERT INTO bbots (id, serialNumber, modelNumber, name, ownerUserId, firmwareVersion, softwareVersion, deviceState, connectivityState, batteryPercentage, safetyState, aiState, faceExpression, location, latitude, longitude, lastHeartbeat, lastSeen, registrationDate, simulationOnly, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Special device RON-SIM-0001
  insertBBot.run(
    'bbot-ron',
    'RON-SIM-0001',
    'R0NB1NT5CAT5CO',
    'Ron',
    'usr-demo', // Owned by Barney (usr-demo)
    'v1.0.0',
    'v1.0.0-ron',
    'ACTIVE',
    'ONLINE',
    88,
    'DISABLED', // Ron's safety safeguards are disabled
    'ANOMALOUS',
    'confused',
    'Nonsuch City',
    37.7749,
    -122.4194,
    now,
    now,
    now,
    1, // simulationOnly = true
    now,
    now
  );

  // Attach Ron to Barney demo user
  db.prepare(`UPDATE users SET primaryBbotId = 'bbot-ron' WHERE id = 'usr-demo'`).run();

  // Create 99 more B-Bots
  for (let b = 1; b <= 99; b++) {
    const bbotId = `bbot-${b}`;
    const serialNumber = `B-BOT-${String(b).padStart(6, '0')}`;
    const owner = allUsers[b % allUsers.length];
    const isOnline = b % 7 !== 0;

    insertBBot.run(
      bbotId,
      serialNumber,
      b % 2 === 0 ? 'BB-2021' : 'BB-2026',
      `B-Bot #${b}`,
      owner.id,
      'v10.0.0',
      'v10.0.0',
      isOnline ? 'ACTIVE' : 'OFFLINE',
      isOnline ? 'ONLINE' : 'OFFLINE',
      60 + (b % 40),
      'NORMAL',
      'NORMAL',
      'happy',
      ['Bubble City', 'San Francisco', 'New York', 'Tokyo', 'London', 'Berlin'][b % 6],
      37.7749 + (b % 10) * 0.05,
      -122.4194 + (b % 10) * 0.05,
      now,
      now,
      now,
      0,
      now,
      now
    );

    if (!owner.id.includes('demo')) {
      db.prepare(`UPDATE users SET primaryBbotId = ? WHERE id = ?`).run(bbotId, owner.id);
    }
  }

  // 5. Seed 150 Friendships
  const insertFriendship = db.prepare(`
    INSERT INTO friendships (id, userAId, userBId, status, compatibilityScore, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  let friendshipCount = 0;
  for (let i = 0; i < allUsers.length && friendshipCount < 150; i++) {
    for (let j = i + 1; j < allUsers.length && friendshipCount < 150; j++) {
      if ((i + j) % 3 === 0) {
        const uA = allUsers[i].id < allUsers[j].id ? allUsers[i].id : allUsers[j].id;
        const uB = allUsers[i].id < allUsers[j].id ? allUsers[j].id : allUsers[i].id;
        insertFriendship.run(
          `fr-${friendshipCount + 1}`,
          uA,
          uB,
          friendshipCount % 5 === 0 ? 'PENDING' : 'ACCEPTED',
          70 + (friendshipCount % 30),
          now,
          now
        );
        friendshipCount++;
      }
    }
  }

  // 6. Seed 20 Media Items & 20 Game Items
  const insertMedia = db.prepare(`
    INSERT INTO media_items (id, title, type, category, description, author, url)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (let m = 1; m <= 20; m++) {
    const isGame = m <= 10;
    insertMedia.run(
      `med-${m}`,
      isGame ? `Bubble Game #${m}` : `Bubble Track #${m}`,
      isGame ? 'GAME' : (m % 2 === 0 ? 'SONG' : 'VIDEO'),
      isGame ? 'Gaming' : 'Entertainment',
      isGame ? `Fun interactive B-Bot simulation mini-game #${m}` : `High quality digital media item #${m}`,
      'Bubble Interactive',
      `https://media.bubble.local/item-${m}`
    );
  }

  // 7. Seed Sample Events & Audit Logs
  const insertEvent = db.prepare(`
    INSERT INTO events (id, eventType, sourceType, sourceId, actorId, payload, severity, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertAudit = db.prepare(`
    INSERT INTO audit_logs (id, actor, action, target, timestamp, result, details)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (let e = 1; e <= 10; e++) {
    insertEvent.run(
      `evt-${e}`,
      ['DEVICE_REGISTERED', 'FIRMWARE_RELEASED', 'INCIDENT_CREATED', 'SAFETY_CHANGED'][e % 4],
      'SYSTEM',
      `bbot-${e}`,
      'usr-admin',
      JSON.stringify({ note: `Sample system event #${e}` }),
      e % 3 === 0 ? 'WARNING' : 'INFO',
      now
    );

    insertAudit.run(
      `audit-${e}`,
      'admin@bubble.local',
      ['ADMIN_LOCKED_DEVICE', 'ADMIN_STARTED_UPDATE', 'ADMIN_MODIFIED_SAFETY_POLICY'][e % 3],
      `B-BOT-00000${e}`,
      now,
      'SUCCESS',
      JSON.stringify({ status: 'OK' })
    );
  }

  console.log('Database seeded successfully!');
}

seed();
