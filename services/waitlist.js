import axios from "../lib/axios";

export const waitlistService = {
  subscribe: async ({
    firstName,
    lastName,
    email,
    phone,
    service,
    consent = true,
  }) => {
    const response = await axios.post("/waitlist", {
      ...(firstName ? { firstName } : {}),
      ...(lastName ? { lastName } : {}),
      email,
      ...(phone ? { phone } : {}),
      service,
      consent: Boolean(consent),
    });
    return response.data;
  },
};
