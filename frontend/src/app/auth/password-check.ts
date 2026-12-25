import { AbstractControl, ValidationErrors} from '@angular/forms';

export function validPassword(control: AbstractControl): ValidationErrors | null {
    const value: string = control.value;

    if (!value) {
        return null;
    }

    const errors: ValidationErrors = {};

    if (value.length < 8) errors['tooShort'] = true;
    if (!/[A-Z]/.test(value)) errors['noUppercase'] = true;
    if (!/[a-z]/.test(value)) errors['noLowercase'] = true;
    if (!/[0-9]/.test(value)) errors['noNumber'] = true;
    if (!/[^A-Za-z0-9]/.test(value)) errors['noSpecial'] = true;

    return Object.keys(errors).length > 0 ? errors : null;
}