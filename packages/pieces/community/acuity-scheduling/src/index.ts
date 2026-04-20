import { OAuth2PropertyValue, PieceAuth, createPiece } from '@openpieces/pieces-framework';
import {
	addBlockedTimeAction,
	createAppointmentAction,
	createClientAction,
	findAppointmentAction,
	findClientAction,
	rescheduleAppointmentAction,
	updateClientAction,
} from './lib/actions';
import { PieceCategory } from '@openpieces/shared';
import { createCustomApiCallAction } from '@openpieces/pieces-common';
import { API_URL } from './lib/common';
import { appointmentCanceledTrigger, appointmentScheduledTrigger } from './lib/triggers';
import { acuitySchedulingAuth } from './lib/auth';

export const acuityScheduling = createPiece({
	displayName: 'Acuity Scheduling',
	logoUrl: '/cdn/pieces/acuity-scheduling.png',
	auth: acuitySchedulingAuth,
	categories: [PieceCategory.PRODUCTIVITY, PieceCategory.SALES_AND_CRM],
	minimumSupportedRelease: '0.36.1',
	authors: ['onyedikachi-david', 'kishanprmr'],
	actions: [
		addBlockedTimeAction,
		createAppointmentAction,
		createClientAction,
		rescheduleAppointmentAction,
		updateClientAction,
		findAppointmentAction,
		findClientAction,
		createCustomApiCallAction({
			auth: acuitySchedulingAuth,
			baseUrl: () => API_URL,
			authMapping: async (auth) => {
				return {
					Authorization: `Bearer ${auth.access_token}`,
				};
			},
		}),
	],
	triggers: [appointmentCanceledTrigger, appointmentScheduledTrigger],
});
