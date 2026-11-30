import { BaseApiService } from './api.service';

class StellarService extends BaseApiService {
  async getAllowance(address: string): Promise<number> {
    const res = await this.api.get<{ allowance: number }>(`/stellar/allowance?address=${encodeURIComponent(address)}`);
    return res.data.allowance;
  }

  async checkTrustline(address: string): Promise<{ hasTrustline: boolean; xdr?: string }> {
    const res = await this.api.get<{ hasTrustline: boolean; xdr?: string }>(`/stellar/trustline?address=${encodeURIComponent(address)}`);
    return res.data;
  }

  async buildApproveTx(address: string, capUsdc: number): Promise<string> {
    const res = await this.api.post<{ xdr: string }>('/stellar/approve-tx', { address, capUsdc });
    return res.data.xdr;
  }

  async submitTx(signedXdr: string, logMeta?: { user_address: string; amount: number; token: string }): Promise<string> {
    const res = await this.api.post<{ txHash: string }>('/stellar/submit-tx', { signedXdr, logMeta });
    return res.data.txHash;
  }
}

export const stellarService = new StellarService();
