import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavigatorOnline } from './navigator-online';

describe('NavigatorOnline', () => {
  let component: NavigatorOnline;
  let fixture: ComponentFixture<NavigatorOnline>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavigatorOnline],
    }).compileComponents();

    fixture = TestBed.createComponent(NavigatorOnline);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
