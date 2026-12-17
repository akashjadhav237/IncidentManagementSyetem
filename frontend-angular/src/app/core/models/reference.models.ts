// Mirrors backend/IncidentAgent.Application/ReferenceData/ReferenceDataDtos.cs

export interface Category {
  id: string;
  name: string;
  description: string | null;
}

export interface ApplicationService {
  id: string;
  name: string;
  description: string | null;
  ownerTeam: string | null;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
}
