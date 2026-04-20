import { PieceAuth } from '@openpieces/pieces-framework';
import { HttpMethod } from '@openpieces/pieces-common';
import { makeRequest } from './common';

const markdownDescription = `
Obtain your API key from [Dashboard Setting](https://dashboard.exa.ai/api-keys).
`;

export const exaAuth = PieceAuth.SecretText({
  displayName: 'API Key',
  description: markdownDescription,
  required: true,
  validate:async ({auth})=>{
    try
    {
      await makeRequest(auth,HttpMethod.POST,
        '/search',{query:'OpenPieces'}
      )

      return{
        valid:true
      }

    }catch(e)
    {
      return{
        valid:false,
        error:'Invalid API Key.'
      }
    }
  }
});
