# 🧪 Fluidez Profesional - Comprehensive Testing Guide

## Overview

This guide provides complete testing strategies to ensure Fluidez Profesional works correctly before and after production launch.

---

## 📋 TESTING LEVELS

### Level 1: Unit Tests (Developer)
**Coverage Target**: 70%  
**Current**: ~40% (35 tests passing)

```bash
# Run unit tests
npm test

# Run with coverage
npm run test:coverage

# Run in watch mode
npm run test:watch
```

**Test Suites**:
- ✅ `useProfile.test.tsx` - Hook functionality
- ✅ `adaptive-difficulty.test.ts` - Difficulty algorithm
- ✅ `validation.test.ts` - API schema validation
- ⚠️ `NotebookService.test.ts` - Fails on Node 18 (upgrade to Node 20)

---

### Level 2: Integration Tests (API)

#### Manual API Testing

**1. Test Voice API**
```bash
curl -X POST http://localhost:3000/api/voice \
  -H "Content-Type: application/json" \
  -d '{
    "transcript": "Hello, I need help preparing my quarterly report",
    "context": "Business meeting"
  }'
```

**Expected Response**:
```json
{
  "response": "I'd be happy to help you prepare your quarterly report...",
  "transcript": "Hello, I need help preparing my quarterly report",
  "timestamp": "2026-03-15T..."
}
```

**2. Test Grade API**
```bash
curl -X POST http://localhost:3000/api/grade \
  -H "Content-Type: application/json" \
  -d '{
    "userResponse": "Based on my analysis of the current market conditions and our strategic positioning, I recommend we proceed with a phased rollout approach. This will allow us to mitigate risks while maintaining momentum. Our core competencies in customer engagement and operational excellence position us well for sustainable growth. Furthermore, by leveraging our existing infrastructure, we can optimize resource allocation and maximize ROI.",
    "scenario": "Board presentation",
    "difficulty": "Normal"
  }'
```

**Expected**: JSON with score (0-100), CEFR level, and dimension breakdowns

**3. Test HPAS API**
```bash
curl -X POST http://localhost:3000/api/hpas \
  -H "Content-Type: application/json" \
  -d '{
    "persona": "skeptic",
    "tension": 7,
    "userMessage": "I believe our strategy is sound because we have market data supporting this direction",
    "history": []
  }'
```

**Expected**: Adversarial response challenging your argument

**4. Test Rate Limiting**
```bash
# Send 25 rapid requests (limit is 20/min for /api/grade)
for i in {1..25}; do
  curl -X POST http://localhost:3000/api/grade \
    -H "Content-Type: application/json" \
    -d '{"userResponse": "Test response '$i'"}' &
done

# Expected: After 20 requests, receive 429 Too Many Requests
```

---

### Level 3: E2E Tests (Playwright)

**Run E2E Tests**:
```bash
# Install Playwright browsers (first time only)
npx playwright install

# Run all E2E tests
npx playwright test

# Run with UI
npx playwright test --ui

# Run specific test file
npx playwright test tests/e2e.spec.ts

# Run with video recording
npx playwright test --video=on
```

**Test Coverage**:
- ✅ Dashboard loads
- ✅ Navigation works
- ✅ All training modules accessible
- ✅ Simulation hub functional
- ✅ API endpoints respond
- ✅ Responsive design (mobile/tablet/desktop)

---

### Level 4: Manual User Journey Testing

#### Journey 1: First-Time User

```
1. Landing Page (/)
   [ ] Dashboard loads within 3 seconds
   [ ] All metrics visible (MRI, CEFR, Daily Goals)
   [ ] "Today's Objective" card visible
   [ ] Navigation sidebar shows all modules

2. Practice Hub (/simulation)
   [ ] Inbox displays 3 tasks
   [ ] Clicking task opens response area
   [ ] Text input accepts typing
   [ ] Word count displays
   [ ] "Dispatch" button enabled after typing

3. Grading Flow
   [ ] Submit response (min 45 words)
   [ ] Loading state appears
   [ ] Results display with:
       [ ] Overall score (0-100)
       [ ] CEFR level (A1-C2)
       [ ] 4 dimension spider charts
       [ ] Grammar corrections
       [ ] Model answer
       [ ] Coach note

4. NDS Shadowing (/nds)
   [ ] Page loads with phrase card
   [ ] "Initialize Voice Session" button works
   [ ] Microphone permission prompt appears
   [ ] After permission: voice hub activates
   [ ] "Start Shadowing Round" appears
   [ ] Model phrase plays audio
   [ ] Waveform animates during capture
   [ ] Analysis appears after speaking
   [ ] Scores display (communication, voice, etc.)

5. HPAS Training (/hpas)
   [ ] Persona cards display (3 options)
   [ ] Tension slider works (1-10)
   [ ] "Initiate Stress Protocol" enables after selection
   [ ] Chat interface appears
   [ ] Adversary responds to messages
   [ ] Live metrics update (composure, recovery)
   [ ] Round counter increments

6. Analytics Hub (/analysis)
   [ ] Radar charts render
   [ ] MRI Index displays
   [ ] Session history shows
   [ ] Module breakdown visible
   [ ] Trends calculate correctly

7. AI Coach (/coach)
   [ ] Chat interface loads
   [ ] Input accepts questions
   [ ] AI responds with coaching
   [ ] Conversation history persists
```

---

## 🔍 BROWSER COMPATIBILITY TESTING

### Test Matrix

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Dashboard | [ ] | [ ] | [ ] | [ ] |
| Voice Capture | [ ] | [ ] | [ ] | [ ] |
| Audio Playback | [ ] | [ ] | [ ] | [ ] |
| Animations | [ ] | [ ] | [ ] | [ ] |
| LocalStorage | [ ] | [ ] | [ ] | [ ] |
| Speech Recognition | [ ] | [ ] | [ ] | [ ] |

**Notes**:
- Voice features require Web Speech API support
- Chrome has best speech recognition support
- Safari may require additional permissions

---

## 📱 RESPONSIVE TESTING

### Viewport Sizes

**Mobile (375x667)**:
```
[ ] Navigation collapses appropriately
[ ] Cards stack vertically
[ ] Touch targets > 44px
[ ] No horizontal scrolling
[ ] Text readable without zoom
```

**Tablet (768x1024)**:
```
[ ] Two-column layout where appropriate
[ ] Sidebar accessible
[ ] Touch interactions work
[ ] Images scale correctly
```

**Desktop (1920x1080)**:
```
[ ] All features visible
[ ] No wasted space
[ ] Hover states work
[ ] Keyboard navigation functional
```

---

## ⚡ PERFORMANCE TESTING

### Core Web Vitals Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| LCP (Largest Contentful Paint) | < 2.5s | Chrome DevTools |
| FID (First Input Delay) | < 100ms | Chrome DevTools |
| CLS (Cumulative Layout Shift) | < 0.1 | Chrome DevTools |
| TTI (Time to Interactive) | < 3.5s | Lighthouse |

**How to Measure**:
1. Open Chrome DevTools
2. Go to Lighthouse tab
3. Run audit
4. Check Core Web Vitals section

### API Response Time Targets

| Endpoint | Target | Acceptable |
|----------|--------|------------|
| `/api/voice` | < 1s | < 3s |
| `/api/coach` | < 2s | < 5s |
| `/api/grade` | < 3s | < 8s |
| `/api/hpas` | < 2s | < 5s |

**Monitor in Langfuse**: Analytics → Latency

---

## 🔒 SECURITY TESTING

### Checklist

**Input Validation**:
```
[ ] All APIs reject malformed JSON
[ ] Minimum length validations work
[ ] XSS attempts sanitized
[ ] SQL injection not applicable (no SQL)
```

**Rate Limiting**:
```
[ ] 429 responses after limit exceeded
[ ] Retry-After header present
[ ] Limits reset after duration
```

**Authentication** (Future):
```
[ ] Protected routes require login
[ ] JWT tokens validate correctly
[ ] Session timeout works
```

**CORS**:
```
[ ] Only allowed origins accepted
[ ] Preflight requests handled
[ ] Credentials policy set
```

---

## 🐛 BUG REPORTING TEMPLATE

When you find a bug, document it like this:

```markdown
### Bug Title
[Short description]

### Severity
[Critical/High/Medium/Low]

### Steps to Reproduce
1. Go to [page]
2. Click [button]
3. Enter [input]
4. Observe [behavior]

### Expected Behavior
[What should happen]

### Actual Behavior
[What actually happened]

### Environment
- Browser: [Chrome 122/Firefox 123/Safari 17]
- OS: [Windows 11/macOS 14/Linux]
- Device: [Desktop/Mobile/Tablet]

### Screenshots/Logs
[Attach if applicable]

### Langfuse Trace ID
[If API-related, from Langfuse dashboard]
```

---

## 📊 TEST REPORT TEMPLATE

After testing, create a report:

```markdown
# Test Report - [Date]

## Summary
- Tests Run: [number]
- Passed: [number]
- Failed: [number]
- Blocked: [number]

## Critical Issues
[List any blockers]

## High Priority Issues
[List high severity bugs]

## Performance Metrics
- Avg API Response: [ms]
- LCP: [s]
- FID: [ms]
- CLS: [score]

## Browser Compatibility
[Summary of cross-browser issues]

## Recommendation
[Ready for launch / Needs fixes / More testing]

## Sign-off
Tester: [name]
Date: [date]
```

---

## 🚀 AUTOMATED TESTING SCRIPTS

### Quick Smoke Test

```bash
#!/bin/bash
# save as scripts/smoke-test.sh

echo "🔍 Running Smoke Tests..."

# Test homepage
curl -s http://localhost:3000 | grep -q "Fluidez" && echo "✅ Homepage OK" || echo "❌ Homepage FAIL"

# Test API health
curl -s http://localhost:3000/api/voice | grep -q "status" && echo "✅ Voice API OK" || echo "❌ Voice API FAIL"

# Test session log
curl -s http://localhost:3000/api/session-log | grep -q "sessions" && echo "✅ Session API OK" || echo "❌ Session API FAIL"

echo "Smoke test complete!"
```

### Load Test Script (k6)

```javascript
// save as tests/load-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 10,
  duration: '30s',
};

export default function () {
  // Test homepage
  let res = http.get('http://localhost:3000');
  check(res, { 'homepage status 200': (r) => r.status === 200 });
  
  sleep(1);
  
  // Test grade API
  res = http.post('http://localhost:3000/api/grade', 
    JSON.stringify({
      userResponse: 'Test response with sufficient length for validation',
      scenario: 'Load test'
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  
  check(res, { 
    'grade API status 200': (r) => r.status === 200,
    'grade API response time < 3s': (r) => r.timings.duration < 3000
  });
  
  sleep(1);
}
```

Run with:
```bash
k6 run tests/load-test.js
```

---

## 📞 GETTING HELP

### Debugging Tips

**API Not Responding**:
1. Check server logs: `npm run dev` output
2. Verify environment variables loaded
3. Test with curl directly
4. Check Langfuse for traces

**Voice Not Working**:
1. Check browser permissions
2. Test in Chrome (best support)
3. Verify microphone connected
4. Check browser console for errors

**Build Failing**:
1. Clear cache: `rm -rf node_modules/.cache`
2. Reinstall: `npm install`
3. Check Node.js version: `node --version`
4. Review error message carefully

### Resources

- **Langfuse Dashboard**: https://us.cloud.langfuse.com
- **Vercel Analytics**: https://vercel.com/analytics
- **Chrome DevTools**: F12 → Console/Network tabs
- **Playwright Docs**: https://playwright.dev

---

**Last Updated**: March 15, 2026  
**Maintained By**: Development Team
