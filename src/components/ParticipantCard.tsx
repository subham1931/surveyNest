import { Button, Card, CardContent, Chip, Stack, Typography } from '@mui/material';
import type { Participant } from '../models/types';

interface ParticipantCardProps {
  participant: Participant;
  surveyCount: number;
  onEdit: () => void;
  onDelete: () => void;
  onOpenSurvey: () => void;
}

const ParticipantCard: React.FC<ParticipantCardProps> = ({
  participant,
  surveyCount,
  onEdit,
  onDelete,
  onOpenSurvey
}) => (
  <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', mb: 2 }}>
    <CardContent>
      <Typography variant="h6" fontWeight={600}>
        {participant.name}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        ID: {participant.id}
      </Typography>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1.5 }}>
        <Chip size="small" label={`Age: ${participant.age}`} />
        <Chip size="small" label={`Gender: ${participant.gender}`} />
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
        Phone: {participant.phone}
      </Typography>
      {participant.notes ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Notes: {participant.notes}
        </Typography>
      ) : null}
      <Typography variant="body2" sx={{ mt: 1.25 }}>
        Survey status: {surveyCount > 0 ? `${surveyCount} responses` : 'Pending'}
      </Typography>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
        <Button size="small" variant="outlined" onClick={onOpenSurvey}>
          Survey Form
        </Button>
        <Button size="small" variant="text" onClick={onEdit}>
          Edit
        </Button>
        <Button size="small" color="error" variant="text" onClick={onDelete}>
          Delete
        </Button>
      </Stack>
    </CardContent>
  </Card>
);

export default ParticipantCard;
