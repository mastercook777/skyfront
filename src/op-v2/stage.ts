import './revision.css';
import {startLab} from './transport';
import {Reel} from './reel';
import {Studio} from './studio';
startLab(new Reel(new Studio()));
