import { createIcon } from "./render.js";
import {
  Activity as ActivityData,
  AlertTriangle as AlertTriangleData,
  ArrowDown as ArrowDownData,
  ArrowDownRight as ArrowDownRightData,
  ArrowLeft as ArrowLeftData,
  ArrowRight as ArrowRightData,
  ArrowUp as ArrowUpData,
  ArrowUpRight as ArrowUpRightData,
  Ban as BanData,
  BarChart3 as BarChart3Data,
  Bell as BellData,
  BellRing as BellRingData,
  BookMarked as BookMarkedData,
  BookOpen as BookOpenData,
  Bookmark as BookmarkData,
  BookmarkPlus as BookmarkPlusData,
  Bot as BotData,
  Box as BoxData,
  Boxes as BoxesData,
  Braces as BracesData,
  Building2 as Building2Data,
  Calculator as CalculatorData,
  CalendarClock as CalendarClockData,
  CalendarRange as CalendarRangeData,
  Check as CheckData,
  CheckCheck as CheckCheckData,
  CheckCircle2 as CheckCircle2Data,
  CheckSquare as CheckSquareData,
  ChevronDown as ChevronDownData,
  ChevronRight as ChevronRightData,
  ChevronUp as ChevronUpData,
  Circle as CircleData,
  CircleAlert as CircleAlertData,
  CircleCheck as CircleCheckData,
  CircleDashed as CircleDashedData,
  CircleGauge as CircleGaugeData,
  CirclePause as CirclePauseData,
  CirclePlay as CirclePlayData,
  CircleSlash2 as CircleSlash2Data,
  CircleX as CircleXData,
  ClipboardCheck as ClipboardCheckData,
  ClipboardPaste as ClipboardPasteData,
  Clock as ClockData,
  Code2 as Code2Data,
  Compass as CompassData,
  Copy as CopyData,
  CornerDownLeft as CornerDownLeftData,
  CornerDownRight as CornerDownRightData,
  CornerUpRight as CornerUpRightData,
  Cpu as CpuData,
  CreditCard as CreditCardData,
  Database as DatabaseData,
  DatabaseZap as DatabaseZapData,
  Diff as DiffData,
  Download as DownloadData,
  Edit3 as Edit3Data,
  ExternalLink as ExternalLinkData,
  Eye as EyeData,
  EyeOff as EyeOffData,
  File as FileData,
  FileJson2 as FileJson2Data,
  FilePlus2 as FilePlus2Data,
  FileSpreadsheet as FileSpreadsheetData,
  FileText as FileTextData,
  Filter as FilterData,
  Flag as FlagData,
  FlaskConical as FlaskConicalData,
  Focus as FocusData,
  FolderKanban as FolderKanbanData,
  FolderPlus as FolderPlusData,
  FolderTree as FolderTreeData,
  Gauge as GaugeData,
  GitBranch as GitBranchData,
  GitCompare as GitCompareData,
  GitCompareArrows as GitCompareArrowsData,
  GitFork as GitForkData,
  Globe2 as Globe2Data,
  Grid2X2 as Grid2X2Data,
  HardDrive as HardDriveData,
  History as HistoryData,
  Image as ImageData,
  Info as InfoData,
  KeyRound as KeyRoundData,
  Layers as LayersData,
  LayoutDashboard as LayoutDashboardData,
  LayoutGrid as LayoutGridData,
  Library as LibraryData,
  Lightbulb as LightbulbData,
  Link2 as Link2Data,
  List as ListData,
  ListChecks as ListChecksData,
  ListFilter as ListFilterData,
  ListTodo as ListTodoData,
  LoaderCircle as LoaderCircleData,
  Lock as LockData,
  LockKeyhole as LockKeyholeData,
  LogOut as LogOutData,
  MapPin as MapPinData,
  Maximize2 as Maximize2Data,
  Menu as MenuData,
  MessageCircleMore as MessageCircleMoreData,
  MessageSquareText as MessageSquareTextData,
  Mic as MicData,
  Minimize2 as Minimize2Data,
  Moon as MoonData,
  Move as MoveData,
  Network as NetworkData,
  OctagonX as OctagonXData,
  Orbit as OrbitData,
  Package as PackageData,
  PackageOpen as PackageOpenData,
  PackagePlus as PackagePlusData,
  PackageSearch as PackageSearchData,
  PanelLeftClose as PanelLeftCloseData,
  PanelLeftOpen as PanelLeftOpenData,
  PanelRightClose as PanelRightCloseData,
  Paperclip as PaperclipData,
  Pause as PauseData,
  PauseCircle as PauseCircleData,
  Pencil as PencilData,
  PieChart as PieChartData,
  Play as PlayData,
  Plug as PlugData,
  Plus as PlusData,
  Power as PowerData,
  Radar as RadarData,
  Radio as RadioData,
  RefreshCw as RefreshCwData,
  Rocket as RocketData,
  RotateCcw as RotateCcwData,
  Save as SaveData,
  ScrollText as ScrollTextData,
  Search as SearchData,
  SearchCheck as SearchCheckData,
  Send as SendData,
  ServerCog as ServerCogData,
  Settings as SettingsData,
  Settings2 as Settings2Data,
  Share2 as Share2Data,
  ShieldAlert as ShieldAlertData,
  ShieldCheck as ShieldCheckData,
  ShieldOff as ShieldOffData,
  ShieldX as ShieldXData,
  SlidersHorizontal as SlidersHorizontalData,
  Sparkles as SparklesData,
  Square as SquareData,
  Star as StarData,
  Sun as SunData,
  Table2 as Table2Data,
  Tag as TagData,
  Tags as TagsData,
  Terminal as TerminalData,
  ThumbsDown as ThumbsDownData,
  ThumbsUp as ThumbsUpData,
  Trash2 as Trash2Data,
  TrendingUp as TrendingUpData,
  TriangleAlert as TriangleAlertData,
  Unlink as UnlinkData,
  Upload as UploadData,
  UploadCloud as UploadCloudData,
  UserCheck as UserCheckData,
  UserPlus as UserPlusData,
  UserRound as UserRoundData,
  Volume2 as Volume2Data,
  Wand2 as Wand2Data,
  WandSparkles as WandSparklesData,
  Waypoints as WaypointsData,
  Workflow as WorkflowData,
  Wrench as WrenchData,
  X as XData,
  Zap as ZapData,
  ZoomIn as ZoomInData,
  ZoomOut as ZoomOutData,
} from "./data.js";

export { createIcon, type IconProps, type IconComponent } from "./render.js";
export type { IconData } from "./data.js";

export const Activity = /* @__PURE__ */ createIcon("Activity", ActivityData);
export const AlertTriangle = /* @__PURE__ */ createIcon("AlertTriangle", AlertTriangleData);
export const ArrowDown = /* @__PURE__ */ createIcon("ArrowDown", ArrowDownData);
export const ArrowDownRight = /* @__PURE__ */ createIcon("ArrowDownRight", ArrowDownRightData);
export const ArrowLeft = /* @__PURE__ */ createIcon("ArrowLeft", ArrowLeftData);
export const ArrowRight = /* @__PURE__ */ createIcon("ArrowRight", ArrowRightData);
export const ArrowUp = /* @__PURE__ */ createIcon("ArrowUp", ArrowUpData);
export const ArrowUpRight = /* @__PURE__ */ createIcon("ArrowUpRight", ArrowUpRightData);
export const Ban = /* @__PURE__ */ createIcon("Ban", BanData);
export const BarChart3 = /* @__PURE__ */ createIcon("BarChart3", BarChart3Data);
export const Bell = /* @__PURE__ */ createIcon("Bell", BellData);
export const BellRing = /* @__PURE__ */ createIcon("BellRing", BellRingData);
export const BookMarked = /* @__PURE__ */ createIcon("BookMarked", BookMarkedData);
export const BookOpen = /* @__PURE__ */ createIcon("BookOpen", BookOpenData);
export const Bookmark = /* @__PURE__ */ createIcon("Bookmark", BookmarkData);
export const BookmarkPlus = /* @__PURE__ */ createIcon("BookmarkPlus", BookmarkPlusData);
export const Bot = /* @__PURE__ */ createIcon("Bot", BotData);
export const Box = /* @__PURE__ */ createIcon("Box", BoxData);
export const Boxes = /* @__PURE__ */ createIcon("Boxes", BoxesData);
export const Braces = /* @__PURE__ */ createIcon("Braces", BracesData);
export const Building2 = /* @__PURE__ */ createIcon("Building2", Building2Data);
export const Calculator = /* @__PURE__ */ createIcon("Calculator", CalculatorData);
export const CalendarClock = /* @__PURE__ */ createIcon("CalendarClock", CalendarClockData);
export const CalendarRange = /* @__PURE__ */ createIcon("CalendarRange", CalendarRangeData);
export const Check = /* @__PURE__ */ createIcon("Check", CheckData);
export const CheckCheck = /* @__PURE__ */ createIcon("CheckCheck", CheckCheckData);
export const CheckCircle2 = /* @__PURE__ */ createIcon("CheckCircle2", CheckCircle2Data);
export const CheckSquare = /* @__PURE__ */ createIcon("CheckSquare", CheckSquareData);
export const ChevronDown = /* @__PURE__ */ createIcon("ChevronDown", ChevronDownData);
export const ChevronRight = /* @__PURE__ */ createIcon("ChevronRight", ChevronRightData);
export const ChevronUp = /* @__PURE__ */ createIcon("ChevronUp", ChevronUpData);
export const Circle = /* @__PURE__ */ createIcon("Circle", CircleData);
export const CircleAlert = /* @__PURE__ */ createIcon("CircleAlert", CircleAlertData);
export const CircleCheck = /* @__PURE__ */ createIcon("CircleCheck", CircleCheckData);
export const CircleDashed = /* @__PURE__ */ createIcon("CircleDashed", CircleDashedData);
export const CircleGauge = /* @__PURE__ */ createIcon("CircleGauge", CircleGaugeData);
export const CirclePause = /* @__PURE__ */ createIcon("CirclePause", CirclePauseData);
export const CirclePlay = /* @__PURE__ */ createIcon("CirclePlay", CirclePlayData);
export const CircleSlash2 = /* @__PURE__ */ createIcon("CircleSlash2", CircleSlash2Data);
export const CircleX = /* @__PURE__ */ createIcon("CircleX", CircleXData);
export const ClipboardCheck = /* @__PURE__ */ createIcon("ClipboardCheck", ClipboardCheckData);
export const ClipboardPaste = /* @__PURE__ */ createIcon("ClipboardPaste", ClipboardPasteData);
export const Clock = /* @__PURE__ */ createIcon("Clock", ClockData);
export const Code2 = /* @__PURE__ */ createIcon("Code2", Code2Data);
export const Compass = /* @__PURE__ */ createIcon("Compass", CompassData);
export const Copy = /* @__PURE__ */ createIcon("Copy", CopyData);
export const CornerDownLeft = /* @__PURE__ */ createIcon("CornerDownLeft", CornerDownLeftData);
export const CornerDownRight = /* @__PURE__ */ createIcon("CornerDownRight", CornerDownRightData);
export const CornerUpRight = /* @__PURE__ */ createIcon("CornerUpRight", CornerUpRightData);
export const Cpu = /* @__PURE__ */ createIcon("Cpu", CpuData);
export const CreditCard = /* @__PURE__ */ createIcon("CreditCard", CreditCardData);
export const Database = /* @__PURE__ */ createIcon("Database", DatabaseData);
export const DatabaseZap = /* @__PURE__ */ createIcon("DatabaseZap", DatabaseZapData);
export const Diff = /* @__PURE__ */ createIcon("Diff", DiffData);
export const Download = /* @__PURE__ */ createIcon("Download", DownloadData);
export const Edit3 = /* @__PURE__ */ createIcon("Edit3", Edit3Data);
export const ExternalLink = /* @__PURE__ */ createIcon("ExternalLink", ExternalLinkData);
export const Eye = /* @__PURE__ */ createIcon("Eye", EyeData);
export const EyeOff = /* @__PURE__ */ createIcon("EyeOff", EyeOffData);
export const File = /* @__PURE__ */ createIcon("File", FileData);
export const FileJson2 = /* @__PURE__ */ createIcon("FileJson2", FileJson2Data);
export const FilePlus2 = /* @__PURE__ */ createIcon("FilePlus2", FilePlus2Data);
export const FileSpreadsheet = /* @__PURE__ */ createIcon("FileSpreadsheet", FileSpreadsheetData);
export const FileText = /* @__PURE__ */ createIcon("FileText", FileTextData);
export const Filter = /* @__PURE__ */ createIcon("Filter", FilterData);
export const Flag = /* @__PURE__ */ createIcon("Flag", FlagData);
export const FlaskConical = /* @__PURE__ */ createIcon("FlaskConical", FlaskConicalData);
export const Focus = /* @__PURE__ */ createIcon("Focus", FocusData);
export const FolderKanban = /* @__PURE__ */ createIcon("FolderKanban", FolderKanbanData);
export const FolderPlus = /* @__PURE__ */ createIcon("FolderPlus", FolderPlusData);
export const FolderTree = /* @__PURE__ */ createIcon("FolderTree", FolderTreeData);
export const Gauge = /* @__PURE__ */ createIcon("Gauge", GaugeData);
export const GitBranch = /* @__PURE__ */ createIcon("GitBranch", GitBranchData);
export const GitCompare = /* @__PURE__ */ createIcon("GitCompare", GitCompareData);
export const GitCompareArrows = /* @__PURE__ */ createIcon("GitCompareArrows", GitCompareArrowsData);
export const GitFork = /* @__PURE__ */ createIcon("GitFork", GitForkData);
export const Globe2 = /* @__PURE__ */ createIcon("Globe2", Globe2Data);
export const Grid2X2 = /* @__PURE__ */ createIcon("Grid2X2", Grid2X2Data);
export const HardDrive = /* @__PURE__ */ createIcon("HardDrive", HardDriveData);
export const History = /* @__PURE__ */ createIcon("History", HistoryData);
export const Image = /* @__PURE__ */ createIcon("Image", ImageData);
export const Info = /* @__PURE__ */ createIcon("Info", InfoData);
export const KeyRound = /* @__PURE__ */ createIcon("KeyRound", KeyRoundData);
export const Layers = /* @__PURE__ */ createIcon("Layers", LayersData);
export const LayoutDashboard = /* @__PURE__ */ createIcon("LayoutDashboard", LayoutDashboardData);
export const LayoutGrid = /* @__PURE__ */ createIcon("LayoutGrid", LayoutGridData);
export const Library = /* @__PURE__ */ createIcon("Library", LibraryData);
export const Lightbulb = /* @__PURE__ */ createIcon("Lightbulb", LightbulbData);
export const Link2 = /* @__PURE__ */ createIcon("Link2", Link2Data);
export const List = /* @__PURE__ */ createIcon("List", ListData);
export const ListChecks = /* @__PURE__ */ createIcon("ListChecks", ListChecksData);
export const ListFilter = /* @__PURE__ */ createIcon("ListFilter", ListFilterData);
export const ListTodo = /* @__PURE__ */ createIcon("ListTodo", ListTodoData);
export const LoaderCircle = /* @__PURE__ */ createIcon("LoaderCircle", LoaderCircleData);
export const Lock = /* @__PURE__ */ createIcon("Lock", LockData);
export const LockKeyhole = /* @__PURE__ */ createIcon("LockKeyhole", LockKeyholeData);
export const LogOut = /* @__PURE__ */ createIcon("LogOut", LogOutData);
export const MapPin = /* @__PURE__ */ createIcon("MapPin", MapPinData);
export const Maximize2 = /* @__PURE__ */ createIcon("Maximize2", Maximize2Data);
export const Menu = /* @__PURE__ */ createIcon("Menu", MenuData);
export const MessageCircleMore = /* @__PURE__ */ createIcon("MessageCircleMore", MessageCircleMoreData);
export const MessageSquareText = /* @__PURE__ */ createIcon("MessageSquareText", MessageSquareTextData);
export const Mic = /* @__PURE__ */ createIcon("Mic", MicData);
export const Minimize2 = /* @__PURE__ */ createIcon("Minimize2", Minimize2Data);
export const Moon = /* @__PURE__ */ createIcon("Moon", MoonData);
export const Move = /* @__PURE__ */ createIcon("Move", MoveData);
export const Network = /* @__PURE__ */ createIcon("Network", NetworkData);
export const OctagonX = /* @__PURE__ */ createIcon("OctagonX", OctagonXData);
export const Orbit = /* @__PURE__ */ createIcon("Orbit", OrbitData);
export const Package = /* @__PURE__ */ createIcon("Package", PackageData);
export const PackageOpen = /* @__PURE__ */ createIcon("PackageOpen", PackageOpenData);
export const PackagePlus = /* @__PURE__ */ createIcon("PackagePlus", PackagePlusData);
export const PackageSearch = /* @__PURE__ */ createIcon("PackageSearch", PackageSearchData);
export const PanelLeftClose = /* @__PURE__ */ createIcon("PanelLeftClose", PanelLeftCloseData);
export const PanelLeftOpen = /* @__PURE__ */ createIcon("PanelLeftOpen", PanelLeftOpenData);
export const PanelRightClose = /* @__PURE__ */ createIcon("PanelRightClose", PanelRightCloseData);
export const Paperclip = /* @__PURE__ */ createIcon("Paperclip", PaperclipData);
export const Pause = /* @__PURE__ */ createIcon("Pause", PauseData);
export const PauseCircle = /* @__PURE__ */ createIcon("PauseCircle", PauseCircleData);
export const Pencil = /* @__PURE__ */ createIcon("Pencil", PencilData);
export const PieChart = /* @__PURE__ */ createIcon("PieChart", PieChartData);
export const Play = /* @__PURE__ */ createIcon("Play", PlayData);
export const Plug = /* @__PURE__ */ createIcon("Plug", PlugData);
export const Plus = /* @__PURE__ */ createIcon("Plus", PlusData);
export const Power = /* @__PURE__ */ createIcon("Power", PowerData);
export const Radar = /* @__PURE__ */ createIcon("Radar", RadarData);
export const Radio = /* @__PURE__ */ createIcon("Radio", RadioData);
export const RefreshCw = /* @__PURE__ */ createIcon("RefreshCw", RefreshCwData);
export const Rocket = /* @__PURE__ */ createIcon("Rocket", RocketData);
export const RotateCcw = /* @__PURE__ */ createIcon("RotateCcw", RotateCcwData);
export const Save = /* @__PURE__ */ createIcon("Save", SaveData);
export const ScrollText = /* @__PURE__ */ createIcon("ScrollText", ScrollTextData);
export const Search = /* @__PURE__ */ createIcon("Search", SearchData);
export const SearchCheck = /* @__PURE__ */ createIcon("SearchCheck", SearchCheckData);
export const Send = /* @__PURE__ */ createIcon("Send", SendData);
export const ServerCog = /* @__PURE__ */ createIcon("ServerCog", ServerCogData);
export const Settings = /* @__PURE__ */ createIcon("Settings", SettingsData);
export const Settings2 = /* @__PURE__ */ createIcon("Settings2", Settings2Data);
export const Share2 = /* @__PURE__ */ createIcon("Share2", Share2Data);
export const ShieldAlert = /* @__PURE__ */ createIcon("ShieldAlert", ShieldAlertData);
export const ShieldCheck = /* @__PURE__ */ createIcon("ShieldCheck", ShieldCheckData);
export const ShieldOff = /* @__PURE__ */ createIcon("ShieldOff", ShieldOffData);
export const ShieldX = /* @__PURE__ */ createIcon("ShieldX", ShieldXData);
export const SlidersHorizontal = /* @__PURE__ */ createIcon("SlidersHorizontal", SlidersHorizontalData);
export const Sparkles = /* @__PURE__ */ createIcon("Sparkles", SparklesData);
export const Square = /* @__PURE__ */ createIcon("Square", SquareData);
export const Star = /* @__PURE__ */ createIcon("Star", StarData);
export const Sun = /* @__PURE__ */ createIcon("Sun", SunData);
export const Table2 = /* @__PURE__ */ createIcon("Table2", Table2Data);
export const Tag = /* @__PURE__ */ createIcon("Tag", TagData);
export const Tags = /* @__PURE__ */ createIcon("Tags", TagsData);
export const Terminal = /* @__PURE__ */ createIcon("Terminal", TerminalData);
export const ThumbsDown = /* @__PURE__ */ createIcon("ThumbsDown", ThumbsDownData);
export const ThumbsUp = /* @__PURE__ */ createIcon("ThumbsUp", ThumbsUpData);
export const Trash2 = /* @__PURE__ */ createIcon("Trash2", Trash2Data);
export const TrendingUp = /* @__PURE__ */ createIcon("TrendingUp", TrendingUpData);
export const TriangleAlert = /* @__PURE__ */ createIcon("TriangleAlert", TriangleAlertData);
export const Unlink = /* @__PURE__ */ createIcon("Unlink", UnlinkData);
export const Upload = /* @__PURE__ */ createIcon("Upload", UploadData);
export const UploadCloud = /* @__PURE__ */ createIcon("UploadCloud", UploadCloudData);
export const UserCheck = /* @__PURE__ */ createIcon("UserCheck", UserCheckData);
export const UserPlus = /* @__PURE__ */ createIcon("UserPlus", UserPlusData);
export const UserRound = /* @__PURE__ */ createIcon("UserRound", UserRoundData);
export const Volume2 = /* @__PURE__ */ createIcon("Volume2", Volume2Data);
export const Wand2 = /* @__PURE__ */ createIcon("Wand2", Wand2Data);
export const WandSparkles = /* @__PURE__ */ createIcon("WandSparkles", WandSparklesData);
export const Waypoints = /* @__PURE__ */ createIcon("Waypoints", WaypointsData);
export const Workflow = /* @__PURE__ */ createIcon("Workflow", WorkflowData);
export const Wrench = /* @__PURE__ */ createIcon("Wrench", WrenchData);
export const X = /* @__PURE__ */ createIcon("X", XData);
export const Zap = /* @__PURE__ */ createIcon("Zap", ZapData);
export const ZoomIn = /* @__PURE__ */ createIcon("ZoomIn", ZoomInData);
export const ZoomOut = /* @__PURE__ */ createIcon("ZoomOut", ZoomOutData);
