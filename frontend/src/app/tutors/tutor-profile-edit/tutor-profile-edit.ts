import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TutorService, Subject } from '../tutor-service';
import { AuthService } from '../../auth/auth-service';
import { HttpErrorResponse } from '@angular/common/http';
import { Navigation } from '../../navigation/navigation';
import { finalize } from 'rxjs';

@Component({
  imports: [ReactiveFormsModule, Navigation],
  selector: 'app-tutor-profile-edit',
  styleUrl: './tutor-profile-edit.css',
  templateUrl: './tutor-profile-edit.html',
})
export class TutorProfileEdit implements OnInit {
  private fb = inject(FormBuilder);
  private tutors = inject(TutorService);
  private auth = inject(AuthService);

  subjects = signal<Subject[]>([]);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  profileExist = signal(false);
  loaded = signal(false);
  photoFile = signal<File | null>(null);
  photoUrl = signal<string | null>(null);
  imagePreview = signal<string | null>(null);
  loading = signal(false);

  form = this.fb.nonNullable.group({
    bio: ['', Validators.maxLength(500)],
    hourlyRate: [
      null as number | null,
      [Validators.required, Validators.min(5), Validators.max(200)],
    ],
    subjects: [[] as string[], Validators.required],
  });

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;

    if (input.files?.length) {
      const file = input.files[0];
      this.photoFile.set(file);

      const reader = new FileReader();
      reader.onload = () => {
        this.imagePreview.set(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  ngOnInit(): void {
    this.tutors.getSubject().subscribe({
      next: (r) => {
        this.subjects.set(r.subjects);
        this.loadprofile();
      },
      error: () => {
        this.errorMessage.set('Could not load subject list.');
        this.loaded.set(true);
      },
    });
  }

  loadprofile(): void {
    const userId = this.auth.currentUser()?._id;
    if (!userId) {
      this.loaded.set(true);
      return;
    }

    this.tutors.getTutor(userId).subscribe({
      next: (d) => {
        console.log(d);
        const names = d.profile.subjects.map((s) => s.name);
        const ids = this.subjects()
          .filter((c) => names.includes(c.name))
          .map((c) => c._id);

        this.profileExist.set(true);
        this.form.setValue({
          bio: d.profile.bio ?? '',
          hourlyRate: d.profile.hourlyRate,
          subjects: ids,
        });

        this.photoUrl.set(d.profile.photoUrl);
        this.imagePreview.set(this.photoUrl() ?? null);

        this.loaded.set(true);
      },
      error: (err: HttpErrorResponse) => {
        if (err.status !== 404) {
          this.errorMessage.set(err.error?.error ?? 'Could not load profile.');
        }
        this.loaded.set(true);
      },
    });
  }

  toggleSubject(id: string, event: Event) {
    const control = this.form.controls.subjects;
    const checked = (event.target as HTMLInputElement).checked;
    control.setValue(checked ? [...control.value, id] : control.value.filter((x) => x !== id));
    control.markAsTouched();
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const creating = !this.profileExist();

    const value = this.form.getRawValue();
    const body = {
      bio: value.bio,
      hourlyRate: value.hourlyRate as number,
      subjects: value.subjects,
    };

    if (this.photoFile()) {
      this.tutors.getPhotoUrl(this.photoFile()!).subscribe({
        next: (r) => {
          const body = {
            bio: value.bio,
            hourlyRate: value.hourlyRate as number,
            subjects: value.subjects,
            photoUrl: r.url,
          };

          const request = creating
            ? this.tutors.createProfile(body)
            : this.tutors.updateProfile(body);

          this.errorMessage.set(null);
          this.successMessage.set(null);

          request.pipe(finalize(() => this.loading.set(false))).subscribe({
            next: () => {
              this.profileExist.set(true);
              this.successMessage.set(creating ? 'Profile created' : 'Profile updated');
            },
            error: (err: HttpErrorResponse) =>
              this.errorMessage.set(err.error?.error ?? 'Could not save profile.'),
          });
        },
      });
    } else {
      const body = {
        bio: value.bio,
        hourlyRate: value.hourlyRate as number,
        subjects: value.subjects,
      };

      const request = creating ? this.tutors.createProfile(body) : this.tutors.updateProfile(body);

      this.errorMessage.set(null);
      this.successMessage.set(null);

      request.pipe(finalize(() => this.loading.set(false))).subscribe({
        next: () => {
          this.profileExist.set(true);
          this.successMessage.set(creating ? 'Profile created' : 'Profile updated');
        },
        error: (err: HttpErrorResponse) =>
          this.errorMessage.set(err.error?.error ?? 'Could not save profile.'),
      });
    }
  }

}
