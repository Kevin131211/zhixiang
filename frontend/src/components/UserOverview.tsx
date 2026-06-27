import { UserProfile } from '../types/github';

interface UserOverviewProps {
  profile: UserProfile;
}

export default function UserOverview({ profile }: UserOverviewProps) {
  const { user, totalStars, repos } = profile;

  return (
    <div style={{ 
      backgroundColor: '#FFFFFF',
      borderRadius: '12px',
      border: '1px solid #E7E1D7',
      padding: '32px',
      boxShadow: '0 1px 3px rgba(31, 36, 33, 0.04)'
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '24px' }}>
        <img
          src={user.avatar_url}
          alt={user.name}
          style={{
            width: '96px',
            height: '96px',
            borderRadius: '50%',
            border: '3px solid #E7E1D7'
          }}
        />
        <div style={{ flex: 1 }}>
          <h2 style={{ 
            fontSize: '28px',
            fontWeight: '500',
            color: '#1F2421',
            marginBottom: '8px'
          }}>
            {user.name}
          </h2>
          <p style={{
            fontSize: '16px',
            color: '#5C635D',
            marginBottom: '4px'
          }}>
            @{user.login}
          </p>
          {user.bio && (
            <p style={{
              fontSize: '15px',
              color: '#1F2421',
              marginTop: '12px',
              lineHeight: '1.6'
            }}>
              {user.bio}
            </p>
          )}
        </div>
      </div>

      <div style={{ 
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '24px',
        marginTop: '32px',
        paddingTop: '24px',
        borderTop: '1px solid #E7E1D7'
      }}>
        <StatCard label="Followers" value={user.followers} />
        <StatCard label="Following" value={user.following} />
        <StatCard label="Public Repos" value={user.public_repos} />
        <StatCard label="Total Stars" value={totalStars} />
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{
        fontSize: '32px',
        fontWeight: '600',
        color: '#C4612F',
        marginBottom: '4px'
      }}>
        {value.toLocaleString()}
      </div>
      <div style={{
        fontSize: '14px',
        color: '#5C635D',
        fontWeight: '300'
      }}>
        {label}
      </div>
    </div>
  );
}
