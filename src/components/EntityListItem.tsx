import { Button, ListItem, Stack, Typography } from '@mui/material';

interface EntityListItemProps {
  title: string;
  subtitle?: string;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const EntityListItem: React.FC<EntityListItemProps> = ({
  title,
  subtitle,
  onOpen,
  onEdit,
  onDelete
}) => (
  <ListItem
    sx={{
      py: 1.25,
      px: 0,
      borderBottom: '1px solid',
      borderColor: 'divider',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 2
    }}
  >
    <Stack spacing={0.5}>
      <Typography variant="subtitle1" fontWeight={600}>
        {title}
      </Typography>
      {subtitle ? (
        <Typography variant="body2" color="text.secondary">
          {subtitle}
        </Typography>
      ) : null}
    </Stack>
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
      <Button size="small" variant="contained" onClick={onOpen}>
        Open
      </Button>
      <Button size="small" variant="text" onClick={onEdit}>
        Edit
      </Button>
      <Button size="small" color="error" variant="text" onClick={onDelete}>
        Delete
      </Button>
    </Stack>
  </ListItem>
);

export default EntityListItem;
