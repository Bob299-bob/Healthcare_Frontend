import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProviderAvailability } from './provider-availability';

describe('ProviderAvailability', () => {
  let component: ProviderAvailability;
  let fixture: ComponentFixture<ProviderAvailability>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProviderAvailability]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProviderAvailability);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
