# Integration Plan for Group Discussion Interviews

## Overview

Extract core AI handling logic from GroupDiscussion.jsx, remove new UI components, and integrate into existing Interview.jsx while keeping the existing UI. Connect with backend and routes correctly.

## Steps

### 1. Extract Core Logic from GroupDiscussion.jsx

- [ ] Extract topic generation logic
- [ ] Extract AI participant management
- [ ] Extract user contribution evaluation
- [ ] Extract discussion flow management
- [ ] Remove all UI components (JSX, styling)

### 3. Update Backend Services (aiService.js)

- [ ] Add group discussion specific functions
- [ ] Update question generation for different interview types
- [ ] Update answer evaluation for different types

### 4. Update Backend Controller (interviewController.js)

- [ ] Add support for group discussion interviews
- [ ] Add support for case study interviews
- [ ] Update answer submission logic for different types

### 5. Update Interview.jsx Component

- [ ] Add logic to handle different interview types (gd)
- [ ] Integrate extracted core logic
- [ ] Keep existing UI components
- [ ] Update state management for different flows

### 6. Update Routes and App.jsx

- [ ] Add routes for group discussion interviews
- [ ] Update navigation logic

### 7. Test Integration

- [ ] Test group discussion flow
- [ ] Ensure existing interviews still work
- [ ] Verify backend connections
