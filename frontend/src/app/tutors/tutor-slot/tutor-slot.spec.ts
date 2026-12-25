import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TutorSlot } from './tutor-slot';

describe('TutorSlot', () => {
  let component: TutorSlot;
  let fixture: ComponentFixture<TutorSlot>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TutorSlot],
    }).compileComponents();

    fixture = TestBed.createComponent(TutorSlot);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
