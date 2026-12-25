import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TutorProfileEdit } from './tutor-profile-edit';

describe('TutorProfileEdit', () => {
  let component: TutorProfileEdit;
  let fixture: ComponentFixture<TutorProfileEdit>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TutorProfileEdit],
    }).compileComponents();

    fixture = TestBed.createComponent(TutorProfileEdit);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
