import { Box, IconButton, Typography } from '@mui/material';
import AddLinkIcon from '@mui/icons-material/AddLink';
import type { NodeType } from '../types';

export interface NodeTooltipData {
  type: NodeType;
  col: number;
  row: number;
  x: number;
  y: number;
  onConnect: () => void;
}

interface NodeTooltipProps {
  data: NodeTooltipData;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

const NodeTooltip = ({ data, onMouseEnter, onMouseLeave }: NodeTooltipProps) => {
  return (
    <Box onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} onPointerDown={(e) => e.stopPropagation()} sx={{
      position: 'fixed',
      left: data.x,
      top: data.y,
      transform: 'translate(-50%, -100%)',
      p: 1,
      bgcolor: 'rgba(0,0,0,0.75)',
      borderRadius: 1,
      pointerEvents: 'auto',
      whiteSpace: 'nowrap',
      display: 'flex',
      alignItems: 'center',
      gap: 0.5,
    }}>
      <Typography variant="caption">{data.type} ({data.col}, {data.row})</Typography>
      <IconButton size="small" onClick={data.onConnect} sx={{ p: 0.25 }}>
        <AddLinkIcon fontSize="inherit" />
      </IconButton>
    </Box>
  );
};

export default NodeTooltip;
