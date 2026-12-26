import { TestBed } from '@angular/core/testing';

import { ClinicalStaff } from './clinical-staff';

describe('ClinicalStaff', () => {
  let service: ClinicalStaff;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ClinicalStaff);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
