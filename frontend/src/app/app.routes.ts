import { Routes } from '@angular/router';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';
import { authGuard } from './auth/guard/auth-guard';
import { Page404 } from './auth/page404/page404';
import { Dashboard } from './dashboard/dashboard';
import { TutorSearch } from './tutors/tutor-search/tutor-search';
import { TutorDetail } from './tutors/tutor-detail/tutor-detail';
import { tutorGuard } from './auth/guard/tutor-guard';
import { TutorProfileEdit } from './tutors/tutor-profile-edit/tutor-profile-edit';
import { TutorSlot } from './tutors/tutor-slot/tutor-slot';
import { learnerGuard } from './auth/guard/learner-guard';
import { BookingLearner } from './bookings/booking-learner/booking-learner';
import { BookingTutor } from './bookings/booking-tutor/booking-tutor';

export const routes: Routes = [
    {path : "", redirectTo: 'dashboard', pathMatch: "full", },
    {path : "login", component : Login, title : 'Login | Jason'},
    {path : "register", component : Register, title : "Register | Jason"},
    {path : "dashboard", component : Dashboard, title : "Dashboard | Jason", canActivate: [authGuard] },
    {path : "tutors", component : TutorSearch, title : "Tutors | Jason", canActivate: [authGuard] },
    {path : "tutors/:userId", component : TutorDetail, title : "Tutors | Jason", canActivate: [authGuard] },
    {path : "my-profile", component : TutorProfileEdit, title : "Tutors | Jason", canActivate: [authGuard, tutorGuard] },
    {path : "my-slots", component : TutorSlot, title : "Tutor-slot | Jason", canActivate: [authGuard, tutorGuard] },
    {path : "my-bookings", component : BookingLearner, title : "Booking | Jason", canActivate: [authGuard, learnerGuard] },
    {path : "my-sessions", component : BookingTutor, title : "Session | Jason", canActivate: [authGuard, tutorGuard] },
    {path : "**", component : Page404, title : "Not found | Jason" },
];
