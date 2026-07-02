# CareerPilot AI - Auth Testing Playbook

## Test User Setup (mongo)
```
mongosh --eval "
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'test.user.' + Date.now() + '@example.com',
  name: 'Test User',
  picture: 'https://via.placeholder.com/150',
  auth_provider: 'google',
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('Session token: ' + sessionToken);
print('User ID: ' + userId);
"
```

## Test JWT Auth
```
API_URL=$(grep REACT_APP_BACKEND_URL /app/frontend/.env | cut -d '=' -f2)
# Signup
curl -X POST $API_URL/api/auth/signup -H "Content-Type: application/json" -d '{"email":"demo@careerpilot.ai","password":"Demo1234!","name":"Demo User"}'
# Login
curl -X POST $API_URL/api/auth/login -H "Content-Type: application/json" -d '{"email":"demo@careerpilot.ai","password":"Demo1234!"}'
```

## Google OAuth flow
- Frontend `/login` → click "Continue with Google" → redirects to `auth.emergentagent.com`
- After Google auth returns to `/dashboard#session_id=xxx`
- `AuthCallback` component posts session_id → backend calls Emergent `/session-data` and stores session in `user_sessions` collection with 7 day expiry.

## Session-based auth via cookie
- Cookie name: `session_token` (httpOnly, secure, sameSite=none)
- Backend `/api/auth/me` verifies cookie or Bearer.

## Checklist
- [ ] User doc has `user_id` field
- [ ] Session `user_id` matches user's
- [ ] All queries use `{"_id": 0}` projection
- [ ] `/api/auth/me` returns user
- [ ] Dashboard loads without redirect
