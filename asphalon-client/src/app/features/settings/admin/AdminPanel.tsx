import React, { useCallback, useEffect, useState } from 'react';
import { Box, Text, IconButton, Icon, Icons, Scroll, Input, Badge } from 'folds';
import { Page, PageContent, PageHeader } from '../../../components/page';
import { SequenceCard } from '../../../components/sequence-card';
import { SequenceCardStyle } from '../styles.css';
import { useMatrixClient } from '../../../hooks/useMatrixClient';

const HOMESERVER = 'https://matrix.example.com';

type SynapseUser = {
  name: string;
  displayname?: string;
  deactivated: boolean;
  admin: boolean;
  creation_ts: number;
};

type AdminPanelProps = {
  requestClose: () => void;
};

export function AdminPanel({ requestClose }: AdminPanelProps) {
  const mx = useMatrixClient();
  const token = mx.getAccessToken() ?? '';

  const [users, setUsers] = useState<SynapseUser[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SynapseUser | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = useCallback(
    async (query = '') => {
      setLoading(true);
      try {
        const url = query
          ? `${HOMESERVER}/_synapse/admin/v2/users?name=${encodeURIComponent(query)}&limit=100&guests=false`
          : `${HOMESERVER}/_synapse/admin/v2/users?limit=100&guests=false`;
        const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          setUsers(data.users ?? []);
        }
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const adminAction = async (action: () => Promise<Response>, successMsg: string) => {
    setActionLoading(true);
    try {
      const res = await action();
      if (res.ok) {
        alert(successMsg);
        setSelected(null);
        await fetchUsers(search);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleBan = (user: SynapseUser) => {
    if (!confirm(`Deactivate ${user.name}?`)) return;
    adminAction(
      () =>
        fetch(`${HOMESERVER}/_synapse/admin/v1/deactivate/${encodeURIComponent(user.name)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ erase: false }),
        }),
      'User banned.'
    );
  };

  const handleUnban = (user: SynapseUser) => {
    adminAction(
      () =>
        fetch(`${HOMESERVER}/_synapse/admin/v2/users/${encodeURIComponent(user.name)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ deactivated: false }),
        }),
      'User reactivated.'
    );
  };

  const handleToggleAdmin = (user: SynapseUser) => {
    const newAdmin = !user.admin;
    if (!confirm(`${newAdmin ? 'Grant' : 'Revoke'} admin for ${user.name}?`)) return;
    adminAction(
      () =>
        fetch(`${HOMESERVER}/_synapse/admin/v2/users/${encodeURIComponent(user.name)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ admin: newAdmin }),
        }),
      newAdmin ? 'Admin granted.' : 'Admin removed.'
    );
  };

  const shortName = (userId: string) => userId.split(':')[0].substring(1);

  return (
    <Page>
      <PageHeader outlined={false}>
        <Box grow="Yes" gap="200">
          <Box grow="Yes" alignItems="Center" gap="200">
            <Text size="H3" truncate>
              Admin Panel
            </Text>
          </Box>
          <Box shrink="No">
            <IconButton onClick={requestClose} variant="Surface">
              <Icon src={Icons.Cross} />
            </IconButton>
          </Box>
        </Box>
      </PageHeader>
      <Box grow="Yes">
        <Scroll hideTrack visibility="Hover">
          <PageContent>
            <Box direction="Column" gap="700">
              {/* Users section */}
              <Box direction="Column" gap="100">
                <Text size="L400">Users</Text>
                <Box style={{ marginBottom: 8 }}>
                  <Input
                    placeholder="Search users..."
                    value={search}
                    onChange={(e) => {
                      const val = (e.target as HTMLInputElement).value;
                      setSearch(val);
                      if (val.length === 0 || val.length > 2) fetchUsers(val);
                    }}
                    variant="Background"
                    size="400"
                  />
                </Box>
                <SequenceCard
                  className={SequenceCardStyle}
                  variant="SurfaceVariant"
                  direction="Column"
                  gap="0"
                >
                  {loading ? (
                    <Box style={{ padding: 24 }} justifyContent="Center">
                      <Text size="T300">Loading...</Text>
                    </Box>
                  ) : users.length === 0 ? (
                    <Box style={{ padding: 24 }} justifyContent="Center">
                      <Text size="T300">No users found.</Text>
                    </Box>
                  ) : (
                    users.map((user) => (
                      <Box
                        key={user.name}
                        alignItems="Center"
                        gap="200"
                        style={{
                          padding: '10px 16px',
                          borderBottom: '1px solid var(--bg-surface-border)',
                          cursor: 'pointer',
                        }}
                        onClick={() => setSelected(selected?.name === user.name ? null : user)}
                      >
                        <Box
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            background: user.deactivated ? '#6b7280' : 'var(--bg-positive)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Text size="H6" style={{ color: '#fff' }}>
                            {shortName(user.name).charAt(0).toUpperCase()}
                          </Text>
                        </Box>
                        <Box direction="Column" grow="Yes">
                          <Box alignItems="Center" gap="200">
                            <Text size="T300" truncate>
                              {user.displayname || shortName(user.name)}
                            </Text>
                            {user.admin && (
                              <Badge variant="Warning" radii="300" fill="Soft">
                                <Text size="L400">Admin</Text>
                              </Badge>
                            )}
                          </Box>
                          <Text size="T200" style={{ opacity: 0.6 }}>
                            @{shortName(user.name)}
                          </Text>
                        </Box>
                        <Badge
                          variant={user.deactivated ? 'Critical' : 'Success'}
                          radii="300"
                          fill="Soft"
                        >
                          <Text size="L400">{user.deactivated ? 'Banned' : 'Active'}</Text>
                        </Badge>
                      </Box>
                    ))
                  )}
                </SequenceCard>

                {/* Selected user actions */}
                {selected && (
                  <SequenceCard
                    className={SequenceCardStyle}
                    variant="SurfaceVariant"
                    direction="Column"
                    gap="200"
                  >
                    <Box direction="Column" gap="100" style={{ padding: '12px 16px' }}>
                      <Text size="T300" style={{ fontWeight: 700 }}>
                        {selected.displayname || shortName(selected.name)}
                      </Text>
                      <Text size="T200" style={{ opacity: 0.6 }}>
                        {selected.name}
                      </Text>
                      <Box gap="200" style={{ marginTop: 8, flexWrap: 'wrap' }}>
                        {selected.deactivated ? (
                          <button
                            onClick={() => handleUnban(selected)}
                            disabled={actionLoading}
                            style={{
                              background: 'var(--bg-positive)',
                              color: '#fff',
                              border: 'none',
                              borderRadius: 8,
                              padding: '8px 16px',
                              cursor: 'pointer',
                              fontWeight: 600,
                            }}
                          >
                            Unban
                          </button>
                        ) : (
                          <button
                            onClick={() => handleBan(selected)}
                            disabled={actionLoading}
                            style={{
                              background: 'var(--bg-critical)',
                              color: '#fff',
                              border: 'none',
                              borderRadius: 8,
                              padding: '8px 16px',
                              cursor: 'pointer',
                              fontWeight: 600,
                            }}
                          >
                            Ban
                          </button>
                        )}
                        <button
                          onClick={() => handleToggleAdmin(selected)}
                          disabled={actionLoading}
                          style={{
                            background: 'var(--bg-surface-variant)',
                            color: 'var(--tc-surface-high)',
                            border: '1px solid var(--bg-surface-border)',
                            borderRadius: 8,
                            padding: '8px 16px',
                            cursor: 'pointer',
                            fontWeight: 600,
                          }}
                        >
                          {selected.admin ? 'Remove Admin' : 'Make Admin'}
                        </button>
                        <button
                          onClick={() => setSelected(null)}
                          style={{
                            background: 'transparent',
                            color: 'var(--tc-surface-low)',
                            border: 'none',
                            borderRadius: 8,
                            padding: '8px 16px',
                            cursor: 'pointer',
                          }}
                        >
                          Close
                        </button>
                      </Box>
                    </Box>
                  </SequenceCard>
                )}
              </Box>
            </Box>
          </PageContent>
        </Scroll>
      </Box>
    </Page>
  );
}
