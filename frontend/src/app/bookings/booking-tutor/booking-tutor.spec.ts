import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookingTutor } from './booking-tutor';

describe('BookingTutor', () => {
  let component: BookingTutor;
  let fixture: ComponentFixture<BookingTutor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BookingTutor],
    }).compileComponents();

    fixture = TestBed.createComponent(BookingTutor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
