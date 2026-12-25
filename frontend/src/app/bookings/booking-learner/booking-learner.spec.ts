import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookingLearner } from './booking-learner';

describe('BookingLearner', () => {
  let component: BookingLearner;
  let fixture: ComponentFixture<BookingLearner>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BookingLearner],
    }).compileComponents();

    fixture = TestBed.createComponent(BookingLearner);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
