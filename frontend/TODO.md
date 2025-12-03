# Login Flow Implementation TODO

## Phase 1: Authentication Flow Updates
- [x] Update LoginTeacher.jsx to set teachers=true and route to CourseDetail
- [x] Update LoginStudents.jsx to check course presentation status and route accordingly
- [x] Set const students=true for student login

## Phase 2: CourseDetail Enhancements
- [x] Add logic to check if course has presentation files
- [x] Modify course selection to set appropriate flags for navigation
- [x] Ensure proper navigation based on course status

## Phase 3: Chat.jsx Major Enhancements
- [ ] Add teacher-specific features:
  - [ ] Ban functionality for students
  - [ ] Private chat option when clicking students
  - [ ] "Disable all microphones" control
  - [ ] Session close/terminate functionality
  - [ ] Presentation replacement functionality
  - [ ] Differentiate teacher in participant list
- [ ] Add student-specific restrictions:
  - [ ] Restrict controls (only own microphone)
  - [ ] Disable private chat initiation
  - [ ] Only allow responses to teacher's private messages
  - [ ] Read-only presentation viewing
  - [ ] Hide admin controls

## Phase 4: Backend Enhancements
- [x] Add ban user endpoint in auth.js
- [x] Add private messaging system in chat.js
- [x] Add session management endpoints in courses.js
- [x] Add presentation management endpoints
- [x] Update socket handlers for new features
- [x] Update User and Course models to support ban functionality

## Phase 5: CourseWaitingRoom Updates
- [ ] Ensure proper waiting logic
- [ ] Add notification when course starts
- [ ] Update routing logic

## Phase 6: Testing and Debugging
- [x] Backend startup optimization completed - server now starts in ~553ms
- [x] Fixed Mongoose buffering issue with connection timing
- [ ] Test complete teacher flow: LoginTeacher => CourseDetail => chat
- [ ] Test complete student flow: LoginStudents => CourseWaitingRoom/chat
- [ ] Test all teacher controls in chat
- [ ] Test student restrictions in chat
- [ ] Debug any issues found

## Course IDs for Testing:
- **Mathématiques - Algèbre Linéaire**: 68d3b990761a19683d5140ce (Marie Dubois)
- **Physique - Mécanique**: 68d3b990761a19683d5140d3 (Jean Martin)
- **Informatique - Programmation Web**: 68d3b990761a19683d5140d8 (Sophie Bernard)
